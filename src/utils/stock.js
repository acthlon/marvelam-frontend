export function parseStockError(err) {
  const status = err?.response?.status;
  const data = err?.response?.data;

  const rawAvailable =
    data?.available_stock ??
    data?.stock ??
    data?.remaining_stock;

  const hasNumericStock =
    rawAvailable !== undefined &&
    rawAvailable !== null &&
    !Number.isNaN(Number(rawAvailable));

  const availableStock = hasNumericStock ? Math.max(0, Number(rawAvailable)) : null;

  const stockItems = Array.isArray(data?.items)
    ? data.items.map((entry) => String(entry)).filter(Boolean)
    : [];

  const unwrap = (val) => (Array.isArray(val) ? val[0] : val);

  const rawMessage =
    (typeof data === "string" && data) ||
    unwrap(data?.detail) ||
    unwrap(data?.error) ||
    unwrap(data?.message) ||
    unwrap(data?.non_field_errors) ||
    (stockItems.length > 0 ? stockItems[0] : "") ||
    "";

  const normalizedMsg = String(rawMessage).toLowerCase();
  const mentionsSoldOut =
    normalizedMsg.includes("out of stock") ||
    normalizedMsg.includes("sold out") ||
    normalizedMsg.includes("no stock") ||
    normalizedMsg.includes("unavailable");
  const mentionsInventoryConstraint =
    mentionsSoldOut ||
    normalizedMsg.includes("left in stock") ||
    normalizedMsg.includes("in the cart") ||
    /only\s+\d+\s+(is\s+)?available/.test(normalizedMsg);

  const isStockStatus = status === 400 || status === 409;
  const isOutOfStock =
    availableStock === 0 || (isStockStatus && mentionsSoldOut);
  const isPartialStock =
    availableStock !== null && availableStock > 0;

  return {
    isStockError:
      isStockStatus &&
      (availableStock !== null ||
        stockItems.length > 0 ||
        mentionsInventoryConstraint),
    isOutOfStock,
    isPartialStock,
    availableStock,
    items: stockItems,
    message: rawMessage || "This item is currently out of stock.",
  };
}

/**
 * Evaluates live inventory constraints for a single cart line item.
 * When `available_stock` is absent (null/undefined), treats stock as unrestricted
 * so legacy payloads without the field remain functional.
 */
export function getCartItemStockState(item) {
  const rawStock = item?.available_stock;
  const hasStockField = rawStock !== undefined && rawStock !== null && !Number.isNaN(Number(rawStock));
  const availableStock = hasStockField ? Math.max(0, Number(rawStock)) : null;
  const quantity = Math.max(1, Number(item?.quantity || 1));

  const isOutOfStock = availableStock === 0;
  const isOverLimit = availableStock !== null && availableStock > 0 && quantity > availableStock;
  const isAtMax = availableStock !== null && availableStock > 0 && quantity >= availableStock;
  const isLowStock = availableStock !== null && availableStock > 0 && availableStock <= 10;

  return {
    availableStock,
    quantity,
    isOutOfStock,
    isOverLimit,
    isAtMax,
    isLowStock,
    isInvalid: isOutOfStock || isOverLimit,
  };
}

/**
 * Sums the quantity of a specific variant already present in `cartItems`.
 */
export function getInCartQuantity(
  cartItems,
  { variantId, sku, name, color, colorDisplay, size, sizeDisplay } = {},
) {
  if (!Array.isArray(cartItems) || cartItems.length === 0) return 0;

  const norm = (val) => String(val ?? "").trim().toLowerCase();
  const targetName = norm(name);
  const colorSet = new Set([norm(color), norm(colorDisplay)].filter(Boolean));
  const sizeSet = new Set([norm(size), norm(sizeDisplay)].filter(Boolean));

  return cartItems.reduce((total, item) => {
    const itemVariantId =
      item?.object_id ??
      item?.variant_id ??
      item?.product_var_size_id ??
      item?.material_var_id;

    if (variantId && itemVariantId && Number(itemVariantId) === Number(variantId)) {
      return total + Math.max(0, Number(item?.quantity || 0));
    }

    if (sku && item?.sku && norm(item.sku) === norm(sku)) {
      return total + Math.max(0, Number(item?.quantity || 0));
    }

    const nameMatches = targetName && norm(item?.name) === targetName;
    const colorMatches = colorSet.size === 0 || colorSet.has(norm(item?.color));
    const sizeMatches = sizeSet.size === 0 || sizeSet.has(norm(item?.size));

    if (nameMatches && colorMatches && sizeMatches) {
      return total + Math.max(0, Number(item?.quantity || 0));
    }

    return total;
  }, 0);
}

/**
 * Resolves the shopper-facing alert and adjusted quantity when a partial-stock
 * rejection occurs (distinguishing warehouse drops from full-cart limits).
 */
export function resolvePartialStockFeedback({
  availableStock,
  inCartQty = 0,
  requestedQty = 1,
  serverMessage = "",
  unitSingular = "piece",
  unitPlural = "pieces",
}) {
  const unit = availableStock === 1 ? unitSingular : unitPlural;
  const maxAddable = Math.max(0, availableStock - inCartQty);
  const mentionsCart = /cart|already/i.test(String(serverMessage));

  if (
    (inCartQty > 0 && maxAddable === 0) ||
    (inCartQty === 0 && (availableStock >= requestedQty || mentionsCart))
  ) {
    return {
      nextQty: null,
      alertMessage:
        availableStock === 1
          ? `Maximum reached — the last available ${unitSingular} is already in your cart.`
          : `Maximum reached — all ${availableStock} available ${unitPlural} are already in your cart.`,
    };
  }

  if (inCartQty > 0 && maxAddable > 0) {
    return {
      nextQty: maxAddable,
      alertMessage: `Only ${availableStock} ${unit} left in stock (${inCartQty} already in your cart) — quantity adjusted to ${maxAddable}.`,
    };
  }

  return {
    nextQty: availableStock,
    alertMessage: `Only ${availableStock} ${unit} left in stock — quantity adjusted.`,
  };
}

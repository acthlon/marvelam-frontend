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

  const rawMessage =
    (typeof data === "string" && data) ||
    data?.detail ||
    data?.error ||
    data?.message ||
    (Array.isArray(data?.non_field_errors) ? data.non_field_errors[0] : "") ||
    "";

  const normalizedMsg = String(rawMessage).toLowerCase();
  const mentionsSoldOut =
    normalizedMsg.includes("out of stock") ||
    normalizedMsg.includes("sold out") ||
    normalizedMsg.includes("no stock") ||
    normalizedMsg.includes("unavailable");

  const isStockStatus = status === 400 || status === 409;
  const isOutOfStock =
    availableStock === 0 || (isStockStatus && mentionsSoldOut);
  const isPartialStock =
    availableStock !== null && availableStock > 0;

  return {
    isStockError: isStockStatus && (availableStock !== null || mentionsSoldOut),
    isOutOfStock,
    isPartialStock,
    availableStock,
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

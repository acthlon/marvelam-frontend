import formatNaira from "../../utils/formatNaira";
import { RatingStars } from "../../utils/RatingStar";
import {
  Heart,
  ShoppingCart,
  Ruler,
  Check,
  Scissors,
  Minus,
  Plus,
  Share2,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router";
import { theme, COLOR_HEX_MAP, focusRing } from "../../utils/theme";
import {
  parseStockError,
  getInCartQuantity,
  resolvePartialStockFeedback,
} from "../../utils/stock";
import { useCart } from "../cart/CartContext";
import StockModal from "../common/StockModal";


function ReadyMadeAddToCartButton({
  isOutOfStock,
  submitting,
  added,
  onClick,
  compact = false,
}) {
  const stateClass = isOutOfStock
    ? "cursor-not-allowed bg-neutral-800 text-neutral-400 border border-white/10"
    : added
      ? "bg-emerald-600 text-white"
      : submitting
        ? "cursor-wait bg-[#FFB400]/75 text-[#0F0F0F]"
        : "bg-[#FFB400] text-[#0F0F0F] hover:bg-[#FFB400]/90 cursor-pointer" +
          (compact ? "" : " hover:scale-[1.01]");

  return (
    <button
      type="button"
      onClick={onClick}
      // Only hard-disable during active network submission or brief confirmation flash
      disabled={submitting || added}
      // Soft-disable when out of stock so clicks still open the StockModal
      aria-disabled={isOutOfStock}
      aria-busy={submitting}
      className={`flex items-center justify-center gap-2 rounded-md font-sans text-sm font-semibold transition-all duration-200 ${focusRing} ${
        compact ? "ml-auto shrink-0 px-5 py-3" : "py-3.5"
      } ${stateClass}`}
    >
      {submitting ? (
        <>
          <Loader2 size={16} className="animate-spin" />
          <span>{compact ? "Adding..." : "Adding to Cart..."}</span>
        </>
      ) : added ? (
        <>
          {compact ? "Added" : "Added to Cart!"} <Check size={16} />
        </>
      ) : isOutOfStock ? (
        "Out of Stock"
      ) : compact ? (
        <>
          Add <ShoppingCart size={16} />
        </>
      ) : (
        <>
          Add to Cart <ShoppingCart size={16} />
        </>
      )}
    </button>
  );
}


export default function ReadyMadeInfoPanel({
  productInfo = {},
  variantDetails = [],
  groupedVariantSizes = null,
  selectedColor,
  onColorChange,
}) {
  const navigate = useNavigate();
  const { addToCart, cartItems } = useCart();

  const [selectedSize, setSelectedSize] = useState(null);
  const [qty, setQty] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);
  const [added, setAdded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Preserves stale-RAM variant stock updates locally without mutating props or refetching
  const [stockOverrides, setStockOverrides] = useState({});
  const [stockAlertMsg, setStockAlertMsg] = useState("");
  const [outOfStockModalOpen, setOutOfStockModalOpen] = useState(false);
  const [isCustomFit, setIsCustomFit] = useState(false);
  const [customMeasurements, setCustomMeasurements] = useState({
    bust: "",
    waist: "",
    hips: "",
    length: "",
  });

  const safeVariants = useMemo(
    () => (Array.isArray(variantDetails) ? variantDetails : []),
    [variantDetails],
  );


  const getEffectiveSizeStock = useCallback(
    (sizeObj) => {
      if (!sizeObj) return 0;
      if (sizeObj.id && stockOverrides[sizeObj.id] !== undefined) {
        return stockOverrides[sizeObj.id];
      }
      if (sizeObj.status && sizeObj.status !== "ACTIVE") {
        return 0;
      }
      return Math.max(0, Number(sizeObj.stock ?? 0));
    },
    [stockOverrides],
  );

 

  const availableColors = useMemo(() => {
    if (safeVariants.length > 0) {
      const hasNestedSizes = safeVariants.some(
        (v) => Array.isArray(v.sizes) || v.color_display,
      );

      if (hasNestedSizes) {
        return safeVariants.map((v) => {
          const isGroupInactive = v.status && v.status !== "ACTIVE";
          const groupStock = isGroupInactive
            ? 0
            : Array.isArray(v.sizes)
              ? v.sizes.reduce((sum, s) => sum + getEffectiveSizeStock(s), 0)
              : stockOverrides[v.id] ?? Math.max(0, Number(v.stock ?? 0));

          return {
            color: v.color,
            color_display: v.color_display || v.color,
            stock: groupStock,
          };
        });
      }

      // Legacy flat variantDetails fallback
      const map = new Map();
      safeVariants.forEach((v) => {
        if (!v.color) return;
        const prev = map.get(v.color);
        const itemStock = getEffectiveSizeStock(v);
        if (prev) {
          prev.stock += itemStock;
        } else {
          map.set(v.color, {
            color: v.color,
            color_display: v.color_display || v.color,
            stock: itemStock,
          });
        }
      });
      return Array.from(map.values());
    }

    if (groupedVariantSizes) {
      return Object.keys(groupedVariantSizes)
        .filter((k) => k !== "null")
        .map((k) => ({
          color: k,
          color_display: k,
          stock: (groupedVariantSizes[k] || []).reduce(
            (sum, s) => sum + getEffectiveSizeStock(s),
            0,
          ),
        }));
    }

    return [];
  }, [safeVariants, groupedVariantSizes, getEffectiveSizeStock, stockOverrides]);

  const currentColorGroup = useMemo(() => {
    return (
      safeVariants.find((v) => v.color === selectedColor) ||
      safeVariants[0] ||
      null
    );
  }, [safeVariants, selectedColor]);

 
  const sizesForColor = useMemo(() => {
    if (!selectedColor) return [];

    if (currentColorGroup && Array.isArray(currentColorGroup.sizes)) {
      return currentColorGroup.sizes;
    }

    if (safeVariants.length > 0) {
      const flat = safeVariants.filter((v) => v.color === selectedColor);
      if (flat.length > 0) {
        return flat.map((s) => ({
          id: s.id,
          size: s.size,
          size_display: s.size_display || s.size,
          stock: s.stock ?? 0,
          status: s.status,
          stock_status:
            s.stock_status || (Number(s.stock) > 0 ? "In stock" : "Out of stock"),
          sku: s.sku,
          price_adjustment: s.price_adjustment || "0.00",
        }));
      }
    }

    if (groupedVariantSizes && groupedVariantSizes[selectedColor]) {
      return (groupedVariantSizes[selectedColor] || []).filter(
        (s) => s.size !== null,
      );
    }

    return [];
  }, [selectedColor, currentColorGroup, safeVariants, groupedVariantSizes]);

  // Resolve the active size variant (user choice, or first in-stock / first size)
  const activeSizeObj = useMemo(() => {
    if (sizesForColor.length === 0) return null;
    if (!isCustomFit && selectedSize) {
      const match = sizesForColor.find((s) => s.size === selectedSize);
      if (match) return match;
    }
    return (
      sizesForColor.find((s) => getEffectiveSizeStock(s) > 0) ||
      sizesForColor[0]
    );
  }, [sizesForColor, selectedSize, isCustomFit, getEffectiveSizeStock]);

  const effectiveSelectedSize = !isCustomFit ? activeSizeObj?.size ?? null : null;

 

  const basePrice = Number(productInfo?.price) || 0;
  const discountedPrice = Number(productInfo?.discounted_price) || basePrice;
  const priceAdjustment = activeSizeObj
    ? Number(activeSizeObj.price_adjustment) || 0
    : 0;
  const finalPrice = discountedPrice + priceAdjustment;
  const hasDiscount = Number(productInfo?.percent_discount) > 0;

  const currentSku =
    activeSizeObj?.sku ||
    currentColorGroup?.sizes?.[0]?.sku ||
    productInfo?.sku ||
    "";

  const currentStock = activeSizeObj
    ? getEffectiveSizeStock(activeSizeObj)
    : Math.max(0, Number(productInfo?.total_stock ?? 0));

  const isOutOfStock = currentStock <= 0;
  const isLowStock = currentStock > 0 && currentStock <= 10;

  const getColorDisplay = (colorCode) => {
    const found = availableColors.find((c) => c.color === colorCode);
    return found?.color_display || colorCode;
  };



  const handleColorClick = (colorCode) => {
    setStockAlertMsg("");
    setSelectedSize(null);
    setIsCustomFit(false);

    const nextGroup = safeVariants.find((v) => v.color === colorCode);
    const nextSizes = Array.isArray(nextGroup?.sizes)
      ? nextGroup.sizes
      : safeVariants.filter((v) => v.color === colorCode);
    const nextDefaultSize =
      nextSizes.find((s) => getEffectiveSizeStock(s) > 0) || nextSizes[0];
    if (nextDefaultSize) {
      const nextStock = getEffectiveSizeStock(nextDefaultSize);
      if (nextStock > 0 && qty > nextStock) {
        setQty(nextStock);
      }
    }

    if (onColorChange) onColorChange(colorCode);
  };

  const handleSizeSelect = (sizeCode) => {
    setStockAlertMsg("");
    if (sizeCode === "CUSTOM") {
      setIsCustomFit(true);
      setSelectedSize(null);
      return;
    }

    setIsCustomFit(false);
    setSelectedSize(sizeCode);

    const nextSizeObj = sizesForColor.find((s) => s.size === sizeCode);
    if (nextSizeObj) {
      const nextStock = getEffectiveSizeStock(nextSizeObj);
      if (nextStock > 0 && qty > nextStock) {
        setQty(nextStock);
      }
    }
  };

  const handleAddToCart = async () => {
    const sizeVariantId = activeSizeObj?.id;
    if (!sizeVariantId || submitting || added) return;

    // Soft-disabled click: inform user with PDP Out-of-Stock modal
    if (isOutOfStock) {
      setOutOfStockModalOpen(true);
      return;
    }

    setStockAlertMsg("");
    setSubmitting(true);
    try {
      await addToCart(qty, sizeVariantId, "productvariantsize");
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch (err) {
      const stockErr = parseStockError(err);

      if (stockErr.isOutOfStock) {
        setStockOverrides((prev) => ({ ...prev, [sizeVariantId]: 0 }));
        setOutOfStockModalOpen(true);
      } else if (stockErr.isPartialStock) {
        const remaining = stockErr.availableStock;
        const inCartQty = getInCartQuantity(cartItems, {
          variantId: sizeVariantId,
          sku: currentSku,
          name: productInfo?.name,
          color: selectedColor,
          colorDisplay: getColorDisplay(selectedColor),
          size: activeSizeObj?.size,
          sizeDisplay: activeSizeObj?.size_display,
        });
        const { nextQty, alertMessage } = resolvePartialStockFeedback({
          availableStock: remaining,
          inCartQty,
          requestedQty: qty,
          serverMessage: stockErr.message,
          unitSingular: "piece",
          unitPlural: "pieces",
        });

        setStockOverrides((prev) => ({ ...prev, [sizeVariantId]: remaining }));
        if (nextQty !== null) setQty(nextQty);
        setStockAlertMsg(alertMessage);
      } else {
        console.error("Add to cart failed:", err);
        setStockAlertMsg(
          stockErr.message || "Unable to add item to cart right now.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const labelClass = `font-sans text-xs font-semibold uppercase tracking-wide ${theme.body}`;

  return (
    <div className="lg:sticky lg:top-40 lg:self-start">
      {/* Quality & New Arrival Badges */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md border border-[#FFB400]/40 bg-[#FFB400]/10 px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-wide text-[#FFB400]">
          {productInfo?.quality_category || "Premium"} Quality
        </span>
        {productInfo?.is_new_arrival && (
          <span className="rounded-md border border-[#FFB400]/40 bg-[#FFB400]/10 px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-wide text-[#FFB400]">
            New Arrival
          </span>
        )}
      </div>

      <h1
        className={`mt-4 font-display text-3xl leading-tight sm:text-4xl ${theme.heading}`}
      >
        {productInfo?.name}
      </h1>

      {/* Rating + SKU */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-sm">
        <div className="flex items-center gap-1.5">
          <RatingStars rating={productInfo?.average_rating} />
          <a href="#reviews" className={`${theme.body} hover:text-[#FFB400]`}>
            ({productInfo?.review_count || 0} Reviews)
          </a>
        </div>
        {currentSku && (
          <>
            <span className={theme.faint} aria-hidden="true">
              |
            </span>
            <span className={theme.muted}>SKU: {currentSku}</span>
          </>
        )}
      </div>

      {/* Price */}
      <div className="mt-5">
        <p className="font-display text-3xl text-[#FFB400]">
          {formatNaira(finalPrice)}
        </p>
        {hasDiscount && (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className={`font-sans text-sm line-through ${theme.faint}`}>
              {formatNaira(basePrice + priceAdjustment)}
            </span>
            <span className="font-sans text-xs font-semibold text-emerald-500">
              Save {formatNaira(basePrice - discountedPrice)} (
              {Math.round(productInfo?.percent_discount || 0)}% off)
            </span>
          </div>
        )}
        {priceAdjustment > 0 && (
          <p className={`mt-1 font-sans text-[11px] ${theme.muted}`}>
            +{formatNaira(priceAdjustment)} price adjustment for this variant
          </p>
        )}
      </div>

      {/* Color Swatches (sold-out color groups remain visible in DOM) */}
      {availableColors.length > 0 && (
        <div className="mt-6">
          <p className={labelClass}>
            Color:{" "}
            <span className={`font-normal normal-case ${theme.strong}`}>
              {selectedColor ? getColorDisplay(selectedColor) : "—"}
            </span>
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            {availableColors.map((colorObj) => {
              const colorCode = colorObj.color;
              const colorDisplay = colorObj.color_display;
              const isSelected = selectedColor === colorCode;
              const colorSoldOut = colorObj.stock <= 0;
              const hex =
                COLOR_HEX_MAP[colorCode?.toUpperCase()] ||
                COLOR_HEX_MAP[colorDisplay?.toUpperCase()] ||
                "#333333";

              return (
                <button
                  key={colorCode}
                  type="button"
                  onClick={() => handleColorClick(colorCode)}
                  aria-label={colorDisplay}
                  aria-pressed={isSelected}
                  className={`flex min-h-[2.5rem] items-center gap-2 rounded-full border px-3.5 py-1.5 font-sans text-xs font-semibold transition-all duration-150 cursor-pointer ${focusRing} ${
                    isSelected
                      ? colorSoldOut
                        ? "border-red-500/70 bg-red-500/10 text-red-400 ring-2 ring-red-500/20"
                        : "border-[#FFB400] bg-[#FFB400]/15 text-[#FFB400] ring-2 ring-[#FFB400]/30"
                      : colorSoldOut
                        ? "border-white/10 text-white/40 hover:border-white/25"
                        : theme.chip
                  }`}
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-white/20"
                    style={{ backgroundColor: hex }}
                  />
                  <span className={colorSoldOut ? "line-through" : ""}>
                    {colorDisplay}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Size Selector (INACTIVE & 0-stock variants remain visible in DOM) */}
      {sizesForColor.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <p className={labelClass}>
              Size:{" "}
              <span className={`font-normal normal-case ${theme.strong}`}>
                {isCustomFit
                  ? "Custom"
                  : activeSizeObj?.size_display ||
                    effectiveSelectedSize ||
                    "—"}
              </span>
            </p>
            <button
              type="button"
              className={`flex items-center gap-1.5 font-sans text-xs text-[#FFB400] hover:underline ${focusRing}`}
            >
              <Ruler size={13} /> Size Guide
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {sizesForColor.map((sizeObj) => {
              const sizeCode = sizeObj.size;
              const sizeDisplay = sizeObj.size_display || sizeCode;
              const sizeSoldOut = getEffectiveSizeStock(sizeObj) <= 0;
              const isSelected = !isCustomFit && effectiveSelectedSize === sizeCode;

              return (
                <button
                  key={sizeObj.id || sizeCode}
                  type="button"
                  onClick={() => handleSizeSelect(sizeCode)}
                  aria-pressed={isSelected}
                  aria-disabled={sizeSoldOut}
                  title={sizeSoldOut ? `${sizeDisplay} — Out of Stock` : sizeDisplay}
                  className={`flex h-11 min-w-[3rem] items-center justify-center rounded-md border px-3 font-sans text-sm transition-colors duration-150 cursor-pointer ${focusRing} ${
                    isSelected
                      ? sizeSoldOut
                        ? "border-red-500/70 bg-red-500/10 font-semibold text-red-400 line-through ring-2 ring-red-500/20"
                        : "border-[#FFB400] bg-[#FFB400]/10 font-semibold text-[#FFB400]"
                      : sizeSoldOut
                        ? "border-white/10 text-white/35 line-through hover:border-white/25"
                        : theme.chip
                  }`}
                >
                  {sizeCode}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => handleSizeSelect("CUSTOM")}
              aria-pressed={isCustomFit}
              className={`flex h-11 items-center gap-1.5 rounded-md border px-3 font-sans text-xs font-semibold transition-colors duration-150 cursor-pointer ${focusRing} ${
                isCustomFit
                  ? "border-[#FFB400] bg-[#FFB400]/10 text-[#FFB400]"
                  : theme.chip
              }`}
            >
              <Scissors size={13} /> Custom Fit
            </button>
          </div>
        </div>
      )}

      {/* Custom Tailoring Inputs */}
      {isCustomFit && (
        <div className="mt-4 rounded-xl border border-[#FFB400]/40 bg-[#FFB400]/5 p-4">
          <div className="flex items-center gap-2 font-sans text-xs font-semibold text-[#FFB400]">
            <Scissors size={16} />
            <span>Custom Tailoring Measurements (Inches)</span>
          </div>
          <p className={`mt-1 font-sans text-[11px] ${theme.body}`}>
            Our master tailors will craft this item to your exact measurements.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {["bust", "waist", "hips", "length"].map((field) => (
              <div key={field}>
                <label
                  htmlFor={`measure-${field}`}
                  className={`block font-sans text-[10px] uppercase ${theme.body}`}
                >
                  {field}
                </label>
                <input
                  id={`measure-${field}`}
                  type="text"
                  inputMode="decimal"
                  placeholder={`e.g. ${field === "length" ? '58"' : '36"'}`}
                  value={customMeasurements[field]}
                  onChange={(e) =>
                    setCustomMeasurements({
                      ...customMeasurements,
                      [field]: e.target.value,
                    })
                  }
                  className={`mt-1 w-full rounded-md border px-2.5 py-2 font-sans text-base focus:border-[#FFB400] focus:outline-none sm:text-xs ${theme.field}`}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* High-Legibility Stock Status Banner (Red badge for <= 10 or 0) */}
      <div role="status" aria-live="polite" className="mt-5">
        {isOutOfStock ? (
          <p className="inline-flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-1.5 font-sans text-sm sm:text-base font-semibold text-red-500">
            ✕ Out of Stock
          </p>
        ) : isLowStock ? (
          <p className="inline-flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-1.5 font-sans text-sm sm:text-base font-semibold text-red-500">
            &#9679; Only {currentStock}{" "}
            {currentStock === 1 ? "piece" : "pieces"} left in stock
          </p>
        ) : (
          <p className="font-sans text-sm sm:text-base font-semibold text-emerald-400">
            ✓ In stock ({currentStock} available)
          </p>
        )}
      </div>

      {/* Quantity Stepper */}
      <div className="mt-4 flex items-center gap-4">
        <div className={`flex items-center rounded-md border ${theme.field}`}>
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={isOutOfStock || qty <= 1}
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className={`flex h-11 w-11 items-center justify-center transition-opacity ${focusRing} ${
              isOutOfStock || qty <= 1
                ? "opacity-30 cursor-not-allowed"
                : "opacity-75 hover:text-[#FFB400] hover:opacity-100 cursor-pointer"
            }`}
          >
            <Minus size={14} />
          </button>
          <span
            className={`w-8 text-center font-sans text-sm font-semibold ${theme.strong}`}
            aria-live="polite"
          >
            {qty}
          </span>
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={isOutOfStock || qty >= currentStock}
            onClick={() =>
              setQty((q) =>
                currentStock > 0 ? Math.min(currentStock, q + 1) : q,
              )
            }
            className={`flex h-11 w-11 items-center justify-center transition-opacity ${focusRing} ${
              isOutOfStock || qty >= currentStock
                ? "opacity-30 cursor-not-allowed"
                : "opacity-75 hover:text-[#FFB400] hover:opacity-100 cursor-pointer"
            }`}
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {/* Partial-Stock / Network Error Inline Alert */}
      {stockAlertMsg && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 font-sans text-xs font-medium text-red-400"
        >
          <AlertCircle size={15} className="shrink-0" />
          <span>{stockAlertMsg}</span>
        </div>
      )}

      {/* CTA Buttons */}
      <div className="mt-5 flex flex-col gap-3">
        <ReadyMadeAddToCartButton
          isOutOfStock={isOutOfStock}
          submitting={submitting}
          added={added}
          onClick={handleAddToCart}
        />
      </div>

      {/* Wishlist + Share */}
      <div
        className={`mt-4 flex items-center gap-6 font-sans text-xs ${theme.body}`}
      >
        <button
          type="button"
          onClick={() => setWishlisted((w) => !w)}
          aria-pressed={wishlisted}
          className={`flex items-center gap-1.5 py-1 hover:text-[#FFB400] ${focusRing}`}
        >
          <Heart
            size={15}
            className={wishlisted ? "fill-[#FFB400] text-[#FFB400]" : ""}
          />
          {wishlisted ? "Added to Wishlist" : "Add to Wishlist"}
        </button>
        <button
          type="button"
          className={`flex items-center gap-1.5 py-1 hover:text-[#FFB400] ${focusRing}`}
        >
          <Share2 size={15} /> Share
        </button>
      </div>

      {/* Sticky Buy Bar for Phones & Tablets */}
      <div
        className={`fixed inset-x-0 bottom-0 z-30 border-t px-4 py-3 backdrop-blur lg:hidden ${theme.bar}`}
      >
        <div className="mx-auto flex max-w-xl items-center gap-4">
          <div className="min-w-0">
            <p className={`truncate font-sans text-[11px] ${theme.muted}`}>
              {productInfo?.name}
            </p>
            <p className="font-display text-xl leading-tight text-[#FFB400]">
              {formatNaira(finalPrice)}
            </p>
          </div>
          <ReadyMadeAddToCartButton
            compact
            isOutOfStock={isOutOfStock}
            submitting={submitting}
            added={added}
            onClick={handleAddToCart}
          />
        </div>
      </div>

      {/* Out-of-Stock PDP Modal */}
      <StockModal
        isOpen={outOfStockModalOpen}
        onClose={() => setOutOfStockModalOpen(false)}
        title="Variant Out of Stock"
        message={`${productInfo?.name || "This item"} (${
          getColorDisplay(selectedColor) || "selected color"
        }${
          activeSizeObj?.size_display || activeSizeObj?.size
            ? `, Size ${activeSizeObj.size_display || activeSizeObj.size}`
            : ""
        }) has been completely bought out and is currently out of stock.`}
        secondaryAction={{
          label: "Choose Another Variant",
          onClick: () => setOutOfStockModalOpen(false),
        }}
        primaryAction={{
          label: "Proceed to Cart",
          onClick: () => {
            setOutOfStockModalOpen(false);
            navigate("/cart");
          },
        }}
      />
    </div>
  );
}

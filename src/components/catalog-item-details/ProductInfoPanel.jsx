import formatNaira from "../../utils/formatNaira";

import { useState,useMemo } from "react";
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
} from "lucide-react";


const t = {
  page: "bg-[#0F0F0F] text-white",
  heading: "text-[#F9FAFB]",
  strong: "text-white",
  body: "text-white/60",
  muted: "text-white/50",
  faint: "text-white/35",
  border: "border-white/10",
  divide: "divide-white/10",
  card: "border-white/10 bg-[#151515]",
  well: "bg-[#1A1A1A]",
  field: "border-white/15 bg-[#1A1A1A] text-white placeholder:text-white/40",
  chip: "border-white/15 text-white/70 hover:border-white/40",
  thumbIdle: "border-white/10 hover:border-white/30",
  floatBtn: "border-white/25 bg-[#0F0F0F]/90 text-white",
  bar: "border-white/10 bg-[#0F0F0F]/95",
};

const COLOR_HEX_MAP = {
  BLK: "#0F0F0F",
  BLACK: "#0F0F0F",
  GLD: "#FFB400",
  GOLD: "#FFB400",
  CHM: "#C9A45C",
  CHAMPAGNE: "#C9A45C",
  EMR: "#1F3D2C",
  EMERALD: "#1F3D2C",
  RED: "#991B1B",
  WHT: "#FFFFFF",
  WHITE: "#FFFFFF",
  BLU: "#1E40AF",
  BLUE: "#1E40AF",
  GRN: "#166534",
  GREEN: "#166534",
  PNK: "#EC4899",
  PINK: "#EC4899",
  SLV: "#C0C0C0",
  SILVER: "#C0C0C0",
  BRN: "#78350F",
  BROWN: "#78350F",
};


const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFB400]";

export default function ProductInfoPanel({
  productInfo,
  variantDetails,
  groupedVariantSizes,
  addToCartUrl,
  selectedColor,
  onColorChange,
  galleryImages = [],
  onAddToCart,
}) {
  const addToCart = onAddToCart;

  // Available colors from variantDetails (new structure) or fallback
  const availableColors = useMemo(() => {
    if (Array.isArray(variantDetails) && variantDetails.length > 0) {
      const hasNewStructure = variantDetails.some(
        (v) => Array.isArray(v.sizes) || v.color_display,
      );
      if (hasNewStructure) {
        return variantDetails
          .filter((v) => !v.status || v.status === "ACTIVE")
          .map((v) => ({
            color: v.color,
            color_display: v.color_display || v.color,
          }));
      }
      // Legacy flat variantDetails
      const map = new Map();
      variantDetails.forEach((v) => {
        if (v.color && !map.has(v.color)) {
          map.set(v.color, {
            color: v.color,
            color_display: v.color_display || v.color,
          });
        }
      });
      return Array.from(map.values());
    }

    if (groupedVariantSizes) {
      return Object.keys(groupedVariantSizes)
        .filter((k) => k !== "null")
        .map((k) => ({ color: k, color_display: k }));
    }

    return [];
  }, [variantDetails, groupedVariantSizes]);

  const currentColorGroup = useMemo(() => {
    if (!selectedColor || !Array.isArray(variantDetails)) return null;
    return variantDetails.find((v) => v.color === selectedColor);
  }, [variantDetails, selectedColor]);

  const sizesForColor = useMemo(() => {
    if (!selectedColor) return [];

    // New backend structure: currentColorGroup.sizes array
    if (currentColorGroup && Array.isArray(currentColorGroup.sizes)) {
      return currentColorGroup.sizes.filter(
        (s) => !s.status || s.status === "ACTIVE",
      );
    }

    // Legacy flat variantDetails array
    if (Array.isArray(variantDetails) && variantDetails.length > 0) {
      const flat = variantDetails.filter((v) => v.color === selectedColor);
      if (flat.length > 0) {
        return flat.map((s) => ({
          id: s.id,
          size: s.size,
          size_display: s.size_display || s.size,
          stock: s.stock ?? 0,
          stock_status:
            s.stock_status || (s.stock > 0 ? "In stock" : "Out of stock"),
          sku: s.sku,
          price_adjustment: s.price_adjustment || "0.00",
        }));
      }
    }

    // Fallback to groupedVariantSizes
    if (groupedVariantSizes && groupedVariantSizes[selectedColor]) {
      return (groupedVariantSizes[selectedColor] || []).filter(
        (s) => s.size !== null,
      );
    }

    return [];
  }, [selectedColor, currentColorGroup, variantDetails, groupedVariantSizes]);

  const [selectedSize, setSelectedSize] = useState(null);
  const [qty, setQty] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);
  const [added, setAdded] = useState(false);
  const [isCustomFit, setIsCustomFit] = useState(false);
  const [customMeasurements, setCustomMeasurements] = useState({
    bust: "",
    waist: "",
    hips: "",
    length: "",
  });

  const getColorDisplay = (colorCode) => {
    const found = availableColors.find((c) => c.color === colorCode);
    return found?.color_display || colorCode;
  };

  const selectedSizeObj = useMemo(() => {
    if (!selectedSize || !sizesForColor) return null;
    return sizesForColor.find((s) => s.size === selectedSize);
  }, [sizesForColor, selectedSize]);

  const basePrice = Number(productInfo.price) || 0;
  const discountedPrice = Number(productInfo.discounted_price) || basePrice;
  const priceAdjustment = selectedSizeObj
    ? Number(selectedSizeObj.price_adjustment) || 0
    : 0;
  const finalPrice = discountedPrice + priceAdjustment;
  const hasDiscount = Number(productInfo.percent_discount) > 0;

  const currentSku =
    selectedSizeObj?.sku || currentColorGroup?.sizes?.[0]?.sku || "";

  const currentStock = selectedSizeObj
    ? Number(selectedSizeObj.stock) || 0
    : sizesForColor.length > 0
      ? sizesForColor.reduce((acc, s) => acc + (Number(s.stock) || 0), 0)
      : Number(productInfo.total_stock) || 0;

  const stockStatus = selectedSizeObj
    ? selectedSizeObj.stock_status ||
      (currentStock > 0 ? "In stock" : "Out of stock")
    : currentStock > 0
      ? "In stock"
      : "Out of stock";

  const handleColorClick = (colorCode) => {
    onColorChange(colorCode);
    setSelectedSize(null);
  };

  const handleSizeSelect = (sizeCode) => {
    if (sizeCode === "CUSTOM") {
      setIsCustomFit(true);
      setSelectedSize(null);
    } else {
      setIsCustomFit(false);
      setSelectedSize(sizeCode);
    }
  };

  const handleAddToCart = () => {
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
    const primaryImg =
      currentColorGroup?.images?.find((img) => img.is_primary)?.image ||
      currentColorGroup?.images?.[0]?.image ||
      galleryImages?.[0] ||
      productInfo.pry_image;

    // Active size object (user selected, or fallback to first in-stock variant)
    const activeSizeObj =
      selectedSizeObj ||
      (sizesForColor && sizesForColor.length > 0
        ? sizesForColor.find((s) => Number(s.stock) > 0) || sizesForColor[0]
        : null);

    const productVarSizeId = activeSizeObj?.id
      ? Number(activeSizeObj.id)
      : null;
    const finalSizeCode = isCustomFit
      ? "Custom"
      : selectedSize || activeSizeObj?.size || null;
    const finalSizeDisplay = isCustomFit
      ? "Custom Fit"
      : selectedSizeObj?.size_display ||
        activeSizeObj?.size_display ||
        finalSizeCode;

    addToCart(
      {
        id: productInfo.id || "product",
        name: productInfo.name,
        price: basePrice,
        discounted_price: discountedPrice,
        price_adjustment: priceAdjustment,
        pry_image: primaryImg,
        sku: currentSku || activeSizeObj?.sku || "",
        product_var_size_id: productVarSizeId,
        model_name: "productvariantsize",
      },
      {
        product_var_size_id: productVarSizeId,
        color: selectedColor,
        colorDisplay: getColorDisplay(selectedColor),
        size: finalSizeCode,
        sizeDisplay: finalSizeDisplay,
        quantity: qty,
        customMeasurements: isCustomFit ? customMeasurements : null,
        addToCartUrl,
      },
    );
  };

  const inStock = currentStock > 0;
  const labelClass = `font-sans text-xs font-semibold uppercase tracking-wide ${t.body}`;

  return (
    <div className="lg:sticky lg:top-40 lg:self-start">
      {/* Badges */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md border border-[#FFB400]/40 bg-[#FFB400]/10 px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-wide text-[#FFB400]">
          {(productInfo.quality_category || "Premium")} Quality
        </span>
        {productInfo.is_new_arrival && (
          <span className="rounded-md border border-[#FFB400]/40 bg-[#FFB400]/10 px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-wide text-[#FFB400]">
            New Arrival
          </span>
        )}
      </div>

      <h1
        className={`mt-4 font-display text-3xl leading-tight sm:text-4xl ${t.heading}`}
      >
        {productInfo.name}
      </h1>

      {/* Rating + SKU */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-sm">
        <div className="flex items-center gap-1.5">
          <RatingStars rating={productInfo.average_rating} />
          <a href="#reviews" className={`${t.body} hover:text-[#FFB400]`}>
            ({productInfo.review_count} Reviews)
          </a>
        </div>
        {currentSku && (
          <>
            <span className={t.faint} aria-hidden="true">
              |
            </span>
            <span className={t.muted}>SKU: {currentSku}</span>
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
            <span className={`font-sans text-sm line-through ${t.faint}`}>
              {formatNaira(basePrice + priceAdjustment)}
            </span>
            <span className="font-sans text-xs font-semibold text-emerald-500">
              Save {formatNaira(basePrice - discountedPrice)} (
              {Math.round(productInfo.percent_discount)}% off)
            </span>
          </div>
        )}
        {priceAdjustment > 0 && (
          <p className={`mt-1 font-sans text-[11px] ${t.muted}`}>
            +{formatNaira(priceAdjustment)} price adjustment for this variant
          </p>
        )}
      </div>

      {/* Color swatches */}
      {availableColors.length > 0 && (
        <div className="mt-6">
          <p className={labelClass}>
            Color:{" "}
            <span className={`font-normal normal-case ${t.strong}`}>
              {selectedColor ? getColorDisplay(selectedColor) : "—"}
            </span>
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            {availableColors.map((colorObj) => {
              const colorCode = colorObj.color;
              const colorDisplay = colorObj.color_display;
              const isSelected = selectedColor === colorCode;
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
                  className={`flex min-h-[2.5rem] items-center gap-2 rounded-full border px-3.5 py-1.5 font-sans text-xs font-semibold transition-all duration-150 ${focusRing} ${
                    isSelected
                      ? "border-[#FFB400] bg-[#FFB400]/15 text-[#FFB400] ring-2 ring-[#FFB400]/30"
                      : t.chip
                  }`}
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-white/20"
                    style={{ backgroundColor: hex }}
                  />
                  <span>{colorDisplay}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Size selector (ready-to-wear only) */}
      {sizesForColor.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <p className={labelClass}>
              Size:{" "}
              <span className={`font-normal normal-case ${t.strong}`}>
                {selectedSizeObj?.size_display ||
                  selectedSize ||
                  (isCustomFit ? "Custom" : "—")}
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
              const isOutOfStock = Number(sizeObj.stock) === 0;
              return (
                <button
                  key={sizeObj.id || sizeCode}
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => handleSizeSelect(sizeCode)}
                  aria-pressed={selectedSize === sizeCode}
                  title={sizeDisplay}
                  className={`flex h-11 min-w-[3rem] items-center justify-center rounded-md border px-3 font-sans text-sm transition-colors duration-150 ${focusRing} ${
                    selectedSize === sizeCode
                      ? "border-[#FFB400] bg-[#FFB400]/10 font-semibold text-[#FFB400]"
                      : isOutOfStock
                        ? "cursor-not-allowed border-neutral-300 line-through opacity-30"
                        : t.chip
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
              className={`flex h-11 items-center gap-1.5 rounded-md border px-3 font-sans text-xs font-semibold transition-colors duration-150 ${focusRing} ${
                isCustomFit
                  ? "border-[#FFB400] bg-[#FFB400]/10 text-[#FFB400]"
                  : t.chip
              }`}
            >
              <Scissors size={13} /> Custom Fit
            </button>
          </div>
        </div>
      )}

      {/* Custom tailoring inputs */}
      {isCustomFit && (
        <div className="mt-4 rounded-xl border border-[#FFB400]/40 bg-[#FFB400]/5 p-4">
          <div className="flex items-center gap-2 font-sans text-xs font-semibold text-[#FFB400]">
            <Scissors size={16} />
            <span>Custom Tailoring Measurements (Inches)</span>
          </div>
          <p className={`mt-1 font-sans text-[11px] ${t.body}`}>
            Our master tailors will craft this item to your exact measurements.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {["bust", "waist", "hips", "length"].map((field) => (
              <div key={field}>
                <label
                  htmlFor={`measure-${field}`}
                  className={`block font-sans text-[10px] uppercase ${t.body}`}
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
                  className={`mt-1 w-full rounded-md border px-2.5 py-2 font-sans text-base focus:border-[#FFB400] focus:outline-none sm:text-xs ${t.field}`}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stock urgency */}
      <div role="status" aria-live="polite">
        {currentStock > 0 && currentStock <= 10 && (
          <p className="mt-4 font-sans text-xs text-[#FFB400]/90">
            &#9679; Only {currentStock} left in stock
          </p>
        )}
        {currentStock > 10 && (
          <p className="mt-4 font-sans text-xs text-emerald-500">
            ✓ {stockStatus} ({currentStock} available)
          </p>
        )}
        {currentStock === 0 && (
          <p className="mt-4 font-sans text-xs text-red-500">✕ Out of Stock</p>
        )}
      </div>

      {/* Quantity */}
      <div className="mt-4 flex items-center gap-4">
        <div className={`flex items-center rounded-md border ${t.field}`}>
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className={`flex h-11 w-11 items-center justify-center opacity-70 hover:text-[#FFB400] hover:opacity-100 ${focusRing}`}
          >
            <Minus size={14} />
          </button>
          <span
            className={`w-8 text-center font-sans text-sm ${t.strong}`}
            aria-live="polite"
          >
            {qty}
          </span>
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() =>
              setQty((q) =>
                currentStock > 0 ? Math.min(currentStock, q + 1) : q + 1,
              )
            }
            className={`flex h-11 w-11 items-center justify-center opacity-70 hover:text-[#FFB400] hover:opacity-100 ${focusRing}`}
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {/* CTA buttons */}
      <div className="mt-5 flex flex-col gap-3">
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!inStock}
          className={`flex items-center justify-center gap-2 rounded-md py-3.5 font-sans text-sm font-semibold transition-all duration-200 ${focusRing} ${
            inStock
              ? "bg-[#FFB400] text-[#0F0F0F] hover:scale-[1.01] hover:bg-[#FFB400]/90"
              : "cursor-not-allowed bg-neutral-300 text-neutral-500"
          }`}
        >
          {added ? (
            <>
              Added to Cart! <Check size={16} />
            </>
          ) : (
            <>
              Add to Cart <ShoppingCart size={16} />
            </>
          )}
        </button>
        <button
          type="button"
          className={`rounded-md border border-[#FFB400] py-3.5 font-sans text-sm font-semibold text-[#FFB400] transition-colors duration-200 hover:bg-[#FFB400]/10 ${focusRing}`}
        >
          Buy Now
        </button>
      </div>

      {/* Wishlist + share */}
      <div
        className={`mt-4 flex items-center gap-6 font-sans text-xs ${t.body}`}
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

      {/* Sticky buy bar for phones & tablets */}
      <div
        className={`fixed inset-x-0 bottom-0 z-30 border-t px-4 py-3 backdrop-blur lg:hidden ${t.bar}`}
      >
        <div className="mx-auto flex max-w-xl items-center gap-4">
          <div className="min-w-0">
            <p className={`truncate font-sans text-[11px] ${t.muted}`}>
              {productInfo.name}
            </p>
            <p className="font-display text-xl leading-tight text-[#FFB400]">
              {formatNaira(finalPrice)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!inStock}
            className={`ml-auto flex shrink-0 items-center justify-center gap-2 rounded-md px-5 py-3 font-sans text-sm font-semibold transition-colors duration-200 ${focusRing} ${
              inStock
                ? "bg-[#FFB400] text-[#0F0F0F] hover:bg-[#FFB400]/90"
                : "cursor-not-allowed bg-neutral-300 text-neutral-500"
            }`}
          >
            {added ? (
              <>
                Added <Check size={16} />
              </>
            ) : inStock ? (
              <>
                Add to Cart <ShoppingCart size={16} />
              </>
            ) : (
              "Out of Stock"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

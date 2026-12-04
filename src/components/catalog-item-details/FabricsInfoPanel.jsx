import formatNaira from "../../utils/formatNaira";
import { RatingStars } from "../../utils/RatingStar";
import {
    Heart,
    ShoppingCart,
    Minus,
    Plus,
    Share2,
    Check,
    Loader2,
} from "lucide-react";

import { useState, useMemo } from "react";
import { theme, COLOR_HEX_MAP, focusRing } from "../../utils/theme";
import { useCart } from "../cart/CartContext"

export default function FabricsInfoPanel({
    productInfo = {},
    variantDetails = [],
    selectedColor,
    onColorChange,
}) {
    // Stepper controls exact continuous yardage directly ($O(1)$ state)
    const MIN_YARDS = 1;
    const [qty, setQty] = useState(MIN_YARDS);
    const [wishlisted, setWishlisted] = useState(false);
    const [added, setAdded] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const { addToCart } = useCart()

    const safeVariants = useMemo(
        () => (Array.isArray(variantDetails) ? variantDetails : []),
        [variantDetails],
    );

    const availableColors = useMemo(() => {
        return safeVariants.map((v) => ({
            color: v.color,
            color_display: v.color_display || v.color,
        }));
    }, [safeVariants]);

    const currentColorGroup = useMemo(() => {
        return (
            safeVariants.find((v) => v.color === selectedColor) ||
            safeVariants[0] ||
            null
        );
    }, [safeVariants, selectedColor]);

    // Pricing calculations ($O(1)$ scalar multiplication)
    const basePrice = Number(productInfo?.price) || 0;
    const discountedPrice = Number(productInfo?.discounted_price) || basePrice;
    const priceAdjustment = Number(currentColorGroup?.price_adjustment) || 0;
    const unitPrice = discountedPrice + priceAdjustment;
    const totalPrice = unitPrice * qty;
    const hasDiscount = discountedPrice > 0 && discountedPrice < basePrice;
    const discountPercent = Math.round(Number(productInfo?.percent_discount) || 0);

    const currentSku =
        currentColorGroup?.sku || productInfo?.sku || "MAC-FAB-MAIN";

    // Stock represents total continuous yards available on the bolt
    const boltStock =
        Number(currentColorGroup?.stock) || Number(productInfo?.total_stock) || 0;
    const inStock = boltStock >= qty;

    const handleColorClick = (colorCode) => {
        if (onColorChange) onColorChange(colorCode);
    };


    const handleAddToCart = async () => {
        const variantId = currentColorGroup?.id;
        if (!variantId || submitting) return; // Prevent duplicate clicks

        setSubmitting(true);
        try {
            await addToCart(qty, variantId, "materialvariant");
            setAdded(true);
            setTimeout(() => setAdded(false), 2000); // Reset after 2s
        } catch (err) {
            console.error("Add to cart failed:", err);
        } finally {
            setSubmitting(false); // Re-enable button
        }
    };


    const labelClass = `font-sans text-xs font-semibold uppercase tracking-wide ${theme.body}`;

    return (
        <div className="lg:sticky lg:top-36 lg:self-start">
            {/* Quality Badge */}
            <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-[#FFB400]/40 bg-[#FFB400]/10 px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-wide text-[#FFB400]">
                    {productInfo?.quality_category || "Premium Quality"}
                </span>
                {productInfo?.is_new_arrival && (
                    <span className="rounded-md border border-[#FFB400]/40 bg-[#FFB400]/10 px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-wide text-[#FFB400]">
                        New Collection
                    </span>
                )}
            </div>

            <h1 className={`mt-4 font-display text-3xl leading-tight sm:text-4xl ${theme.heading}`}>
                {productInfo?.name || "Luxury Fabric Material"}
            </h1>

            {/* Ratings & SKU */}
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-sm">
                <div className="flex items-center gap-1.5">
                    <RatingStars rating={productInfo?.average_rating || 5} />
                    <a href="#reviews" className={`${theme.body} hover:text-[#FFB400]`}>
                        ({productInfo?.review_count || 0} Verified Reviews)
                    </a>
                </div>
                <span className={theme.faint} aria-hidden="true">|</span>
                <span className={theme.muted}>SKU: {currentSku}</span>
            </div>

            {/* Unit Price per Yard */}
            <div className="mt-5 flex items-baseline gap-2">
                <p className="font-display text-3xl text-[#FFB400]">
                    {formatNaira(unitPrice)}
                </p>
                <span className={`font-sans text-sm font-medium ${theme.muted}`}>/ yard</span>
                {hasDiscount && (
                    <div className="ml-2 flex items-center gap-2">
                        <span className={`font-sans text-sm line-through ${theme.faint}`}>
                            {formatNaira(basePrice + priceAdjustment)}
                        </span>
                        <span className="font-sans text-xs font-semibold text-emerald-500">
                            Save {discountPercent}%
                        </span>
                    </div>
                )}
            </div>

            {/* Fabric Color Swatches */}
            <div className="mt-6">
                <p className={labelClass}>
                    Fabric Color:{" "}
                    <span className={`font-normal normal-case ${theme.strong}`}>
                        {currentColorGroup?.color_display || selectedColor || "Select Color"}
                    </span>
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                    {availableColors.map((colorObj) => {
                        const isSelected = selectedColor === colorObj.color;
                        const hex = COLOR_HEX_MAP[colorObj.color?.toUpperCase()] || "#333333";
                        return (
                            <button
                                key={colorObj.color}
                                type="button"
                                onClick={() => handleColorClick(colorObj.color)}
                                aria-pressed={isSelected}
                                className={`flex min-h-[2.5rem] items-center gap-2 rounded-full border px-3.5 py-1.5 font-sans text-xs font-semibold transition-all duration-150 ${focusRing} ${isSelected
                                    ? "border-[#FFB400] bg-[#FFB400]/15 text-[#FFB400] ring-2 ring-[#FFB400]/30"
                                    : theme.chip
                                    }`}
                            >
                                <span
                                    className="h-4 w-4 shrink-0 rounded-full border border-white/20"
                                    style={{ backgroundColor: hex }}
                                />
                                <span>{colorObj.color_display}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Continuous Yardage Controller */}
            <div className="mt-6">
                <div className="flex items-center justify-between">
                    <p className={labelClass}>
                        Quantity:{" "}
                        <span className={`font-normal normal-case ${theme.strong}`}>
                            {qty} {qty === 1 ? "Yard" : "Yards"} (Continuous Cut)
                        </span>
                    </p>
                    <span className={`font-sans text-xs ${theme.muted}`}>
                        Available on bolt: {boltStock} yards
                    </span>
                </div>

                <div className="mt-3 flex items-center gap-4">
                    <div className={`flex items-center rounded-md border ${theme.field}`}>
                        <button
                            type="button"
                            aria-label="Decrease yards"
                            onClick={() => setQty((q) => Math.max(MIN_YARDS, q - 1))}
                            className={`flex h-11 w-11 items-center justify-center opacity-70 hover:text-[#FFB400] hover:opacity-100 ${focusRing}`}
                        >
                            <Minus size={14} />
                        </button>
                        <span className={`w-12 text-center font-sans text-sm font-semibold ${theme.strong}`} aria-live="polite">
                            {qty}
                        </span>
                        <button
                            type="button"
                            aria-label="Increase yards"
                            onClick={() => setQty((q) => Math.min(boltStock || 100, q + 1))}
                            className={`flex h-11 w-11 items-center justify-center opacity-70 hover:text-[#FFB400] hover:opacity-100 ${focusRing}`}
                        >
                            <Plus size={14} />
                        </button>
                    </div>

                    <div className="font-sans text-xs text-white/50">
                        Continuous single-piece cut guaranteed
                    </div>
                </div>
            </div>

            {/* Live Order Total Banner */}
            <div className={`mt-5 flex items-center justify-between rounded-lg border p-3.5 ${theme.card}`}>
                <span className={`font-sans text-xs uppercase tracking-wide ${theme.muted}`}>Total Price:</span>
                <span className="font-display text-2xl text-[#FFB400]">
                    {formatNaira(totalPrice)}
                </span>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex flex-col gap-3">

                <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={!inStock || submitting || added}
                    aria-busy={submitting}
                    className={`flex items-center justify-center gap-2 rounded-md py-3.5 font-sans text-sm cursor-pointer font-semibold transition-all duration-200 ${focusRing} ${!inStock
                            ? "cursor-not-allowed bg-neutral-800 text-neutral-500"
                            : added
                                ? "bg-emerald-600 text-white"
                                : submitting
                                    ? "cursor-wait bg-[#FFB400]/75 text-[#0F0F0F]"
                                    : "bg-[#FFB400] text-[#0F0F0F] hover:scale-[1.01] hover:bg-[#FFB400]/90"
                        }`}
                >
                    {submitting ? (
                        <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>Adding to Cart...</span>
                        </>
                    ) : added ? (
                        <>Added to Cart! <Check size={16} /></>
                    ) : (
                        <>Add {qty} {qty === 1 ? "Yard" : "Yards"} to Cart <ShoppingCart size={16} /></>
                    )}
                </button>
            </div>

            {/* Wishlist & Share */}
            <div className={`mt-4 flex items-center gap-6 font-sans text-xs ${theme.body}`}>
                <button
                    type="button"
                    onClick={() => setWishlisted((w) => !w)}
                    aria-pressed={wishlisted}
                    className={`flex items-center gap-1.5 py-1 hover:text-[#FFB400] ${focusRing}`}
                >
                    <Heart size={15} className={wishlisted ? "fill-[#FFB400] text-[#FFB400]" : ""} />
                    {wishlisted ? "Added to Wishlist" : "Save to Fabric Swatchbook"}
                </button>
                <button
                    type="button"
                    className={`flex items-center gap-1.5 py-1 hover:text-[#FFB400] ${focusRing}`}
                >
                    <Share2 size={15} /> Share Fabric
                </button>
            </div>

            {/* Mobile Sticky Bar */}
            <div className={`fixed inset-x-0 bottom-0 z-30 border-t px-4 py-3 backdrop-blur lg:hidden ${theme.bar}`}>
                <div className="mx-auto flex max-w-xl items-center gap-4">
                    <div className="min-w-0">
                        <p className={`truncate font-sans text-[11px] ${theme.muted}`}>
                            {qty} {qty === 1 ? "Yard" : "Yards"} &bull; {currentColorGroup?.color_display || selectedColor}
                        </p>
                        <p className="font-display text-xl leading-tight text-[#FFB400]">
                            {formatNaira(totalPrice)}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleAddToCart}
                        disabled={!inStock || submitting || added}
                        aria-busy={submitting}
                        className={`ml-auto flex shrink-0 items-center justify-center gap-2 rounded-md px-5 py-3 font-sans text-sm cursor-pointer font-semibold transition-all duration-200 ${focusRing} ${!inStock
                            ? "cursor-not-allowed bg-neutral-800 text-neutral-500"
                            : added
                                ? "bg-emerald-600 text-white"
                                : submitting
                                    ? "cursor-wait bg-[#FFB400]/75 text-[#0F0F0F]"
                                    : "bg-[#FFB400] text-[#0F0F0F] hover:bg-[#FFB400]/90"
                            }`}
                    >
                        {submitting ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                <span>Adding...</span>
                            </>
                        ) : added ? (
                            <>Added <Check size={16} /></>
                        ) : (
                            <>Add to Cart <ShoppingCart size={16} /></>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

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
    AlertCircle,
} from "lucide-react";

import { useState, useMemo } from "react";
import { useNavigate } from "react-router";
import { theme, COLOR_HEX_MAP, focusRing } from "../../utils/theme";
import {
    parseStockError,
    getInCartQuantity,
    resolvePartialStockFeedback,
} from "../../utils/stock";
import { useCart } from "../cart/CartContext";
import StockModal from "../common/StockModal";

function FabricAddToCartButton({
    isOutOfStock,
    submitting,
    added,
    qty,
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
            disabled={submitting || added}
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
                    Add {qty} {qty === 1 ? "Yard" : "Yards"} to Cart <ShoppingCart size={16} />
                </>
            )}
        </button>
    );
}

export default function FabricsInfoPanel({
    productInfo = {},
    variantDetails = [],
    selectedColor,
    onColorChange,
}) {
    const navigate = useNavigate();
    const MIN_YARDS = 1;
    const [qty, setQty] = useState(MIN_YARDS);
    const [wishlisted, setWishlisted] = useState(false);
    const [added, setAdded] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    // Preserves stale-RAM variant stock updates locally without mutating props or refetching
    const [stockOverrides, setStockOverrides] = useState({});
    const [stockAlertMsg, setStockAlertMsg] = useState("");
    const [outOfStockModalOpen, setOutOfStockModalOpen] = useState(false);
    const { addToCart, cartItems } = useCart();

    const safeVariants = useMemo(
        () => (Array.isArray(variantDetails) ? variantDetails : []),
        [variantDetails],
    );

    const availableColors = useMemo(() => {
        return safeVariants.map((v) => ({
            id: v.id,
            color: v.color,
            color_display: v.color_display || v.color,
            stock: stockOverrides[v.id] ?? Number(v.stock ?? 0),
        }));
    }, [safeVariants, stockOverrides]);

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

    // Live variant bolt stock (prefers local stale-RAM override when backend rejects)
    const rawVariantStock =
        currentColorGroup?.stock !== undefined && currentColorGroup?.stock !== null
            ? Number(currentColorGroup.stock)
            : Number(productInfo?.total_stock ?? 0);

    const boltStock =
        currentColorGroup?.id && stockOverrides[currentColorGroup.id] !== undefined
            ? stockOverrides[currentColorGroup.id]
            : Math.max(0, rawVariantStock);

    const isOutOfStock = boltStock <= 0;
    const isLowStock = boltStock > 0 && boltStock <= 10;

    const handleColorClick = (colorCode) => {
        setStockAlertMsg("");
        const nextVariant = safeVariants.find((v) => v.color === colorCode);
        if (nextVariant) {
            const nextStock =
                stockOverrides[nextVariant.id] ?? Number(nextVariant.stock ?? 0);
            if (nextStock > 0 && qty > nextStock) {
                setQty(nextStock);
            }
        }
        if (onColorChange) onColorChange(colorCode);
    };

    const handleAddToCart = async () => {
        const variantId = currentColorGroup?.id;
        if (!variantId || submitting || added) return;

        // Soft-disabled click: inform user with PDP Out-of-Stock modal
        if (isOutOfStock) {
            setOutOfStockModalOpen(true);
            return;
        }

        setStockAlertMsg("");
        setSubmitting(true);
        try {
            await addToCart(qty, variantId, "materialvariant");
            setAdded(true);
            setTimeout(() => setAdded(false), 2000);
        } catch (err) {
            const stockErr = parseStockError(err);

            if (stockErr.isOutOfStock) {
                setStockOverrides((prev) => ({ ...prev, [variantId]: 0 }));
                setOutOfStockModalOpen(true);
            } else if (stockErr.isPartialStock) {
                const remaining = stockErr.availableStock;
                const inCartQty = getInCartQuantity(cartItems, {
                    variantId,
                    sku: currentSku,
                    name: productInfo?.name,
                    color: selectedColor,
                    colorDisplay:
                        currentColorGroup?.color_display || selectedColor,
                });
                const { nextQty, alertMessage } = resolvePartialStockFeedback({
                    availableStock: remaining,
                    inCartQty,
                    requestedQty: qty,
                    serverMessage: stockErr.message,
                    unitSingular: "yard",
                    unitPlural: "yards",
                });

                setStockOverrides((prev) => ({ ...prev, [variantId]: remaining }));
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

            {/* Fabric Color Swatches (sold-out variants remain visible in DOM) */}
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
                        const variantSoldOut = colorObj.stock <= 0;
                        const hex = COLOR_HEX_MAP[colorObj.color?.toUpperCase()] || "#333333";
                        return (
                            <button
                                key={colorObj.color}
                                type="button"
                                onClick={() => handleColorClick(colorObj.color)}
                                aria-pressed={isSelected}
                                className={`flex min-h-[2.5rem] items-center gap-2 rounded-full border px-3.5 py-1.5 font-sans text-xs font-semibold transition-all duration-150 cursor-pointer ${focusRing} ${
                                    isSelected
                                        ? variantSoldOut
                                            ? "border-red-500/70 bg-red-500/10 text-red-400 ring-2 ring-red-500/20"
                                            : "border-[#FFB400] bg-[#FFB400]/15 text-[#FFB400] ring-2 ring-[#FFB400]/30"
                                        : variantSoldOut
                                            ? "border-white/10 text-white/40 hover:border-white/25"
                                            : theme.chip
                                }`}
                            >
                                <span
                                    className="h-4 w-4 shrink-0 rounded-full border border-white/20"
                                    style={{ backgroundColor: hex }}
                                />
                                <span className={variantSoldOut ? "line-through" : ""}>
                                    {colorObj.color_display}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* High-Legibility Stock Status Banner */}
            <div role="status" aria-live="polite" className="mt-5">
                {isOutOfStock ? (
                    <p className="inline-flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-1.5 font-sans text-sm sm:text-base font-semibold text-red-500">
                        ✕ Out of Stock
                    </p>
                ) : isLowStock ? (
                    <p className="inline-flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-1.5 font-sans text-sm sm:text-base font-semibold text-red-500">
                        &#9679; Only {boltStock} {boltStock === 1 ? "yard" : "yards"} left on bolt
                    </p>
                ) : (
                    <p className="font-sans text-sm sm:text-base font-semibold text-emerald-400">
                        ✓ Available on bolt: {boltStock} yards
                    </p>
                )}
            </div>

            {/* Continuous Yardage Controller */}
            <div className="mt-5">
                <p className={labelClass}>
                    Quantity:{" "}
                    <span className={`font-normal normal-case ${theme.strong}`}>
                        {qty} {qty === 1 ? "Yard" : "Yards"} (Continuous Cut)
                    </span>
                </p>

                <div className="mt-3 flex items-center gap-4">
                    <div className={`flex items-center rounded-md border ${theme.field}`}>
                        <button
                            type="button"
                            aria-label="Decrease yards"
                            disabled={isOutOfStock || qty <= MIN_YARDS}
                            onClick={() => setQty((q) => Math.max(MIN_YARDS, q - 1))}
                            className={`flex h-11 w-11 items-center justify-center transition-opacity ${focusRing} ${
                                isOutOfStock || qty <= MIN_YARDS
                                    ? "opacity-30 cursor-not-allowed"
                                    : "opacity-75 hover:text-[#FFB400] hover:opacity-100 cursor-pointer"
                            }`}
                        >
                            <Minus size={14} />
                        </button>
                        <span
                            className={`w-12 text-center font-sans text-sm font-semibold ${theme.strong}`}
                            aria-live="polite"
                        >
                            {qty}
                        </span>
                        <button
                            type="button"
                            aria-label="Increase yards"
                            disabled={isOutOfStock || qty >= boltStock}
                            onClick={() =>
                                setQty((q) => (boltStock > 0 ? Math.min(boltStock, q + 1) : q))
                            }
                            className={`flex h-11 w-11 items-center justify-center transition-opacity ${focusRing} ${
                                isOutOfStock || qty >= boltStock
                                    ? "opacity-30 cursor-not-allowed"
                                    : "opacity-75 hover:text-[#FFB400] hover:opacity-100 cursor-pointer"
                            }`}
                        >
                            <Plus size={14} />
                        </button>
                    </div>

                    <div className="font-sans text-xs text-white/50">
                        Continuous single-piece cut guaranteed
                    </div>
                </div>
            </div>

            {stockAlertMsg && (
                <div
                    role="alert"
                    className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 font-sans text-xs font-medium text-red-400"
                >
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{stockAlertMsg}</span>
                </div>
            )}

            {/* Live Order Total Banner */}
            <div className={`mt-5 flex items-center justify-between rounded-lg border p-3.5 ${theme.card}`}>
                <span className={`font-sans text-xs uppercase tracking-wide ${theme.muted}`}>
                    Total Price:
                </span>
                <span className="font-display text-2xl text-[#FFB400]">
                    {formatNaira(totalPrice)}
                </span>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex flex-col gap-3">
                <FabricAddToCartButton
                    isOutOfStock={isOutOfStock}
                    submitting={submitting}
                    added={added}
                    qty={qty}
                    onClick={handleAddToCart}
                />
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
                            {qty} {qty === 1 ? "Yard" : "Yards"} &bull;{" "}
                            {currentColorGroup?.color_display || selectedColor}
                        </p>
                        <p className="font-display text-xl leading-tight text-[#FFB400]">
                            {formatNaira(totalPrice)}
                        </p>
                    </div>

                    <FabricAddToCartButton
                        compact
                        isOutOfStock={isOutOfStock}
                        submitting={submitting}
                        added={added}
                        qty={qty}
                        onClick={handleAddToCart}
                    />
                </div>
            </div>

            {/* Out-of-Stock PDP Modal */}
            <StockModal
                isOpen={outOfStockModalOpen}
                onClose={() => setOutOfStockModalOpen(false)}
                title="Variant Out of Stock"
                message={`${productInfo?.name || "This fabric"} (${
                    currentColorGroup?.color_display || selectedColor || "selected color"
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

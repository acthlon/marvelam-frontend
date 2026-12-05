import {
  Heart,
  Loader2,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";

import formatNaira from "../../utils/formatNaira";
import { getCartItemStockState } from "../../utils/stock";
import { useCart } from "./CartContext";

function QuantityStepper({
  quantity,
  disableDecrement,
  disableIncrement,
  isDecrementing,
  isIncrementing,
  onDecrement,
  onIncrement,
  compact = false,
}) {
  const btnSize = compact ? "h-8 w-8" : "h-9 w-9";
  const iconSize = compact ? 12 : 13;

  return (
    <div
      className={`flex items-center rounded-md border transition-colors ${isDecrementing || isIncrementing
        ? "border-[#FFB400]/50 bg-[#FFB400]/5"
        : "border-white/15 bg-white/[0.02]"
        }`}
    >
      <button
        type="button"
        disabled={disableDecrement}
        onClick={onDecrement}
        aria-label="Decrease quantity"
        className={`flex ${btnSize} items-center justify-center transition-colors ${isDecrementing
          ? "text-[#FFB400] cursor-wait"
          : disableDecrement
            ? "text-white/25 cursor-not-allowed"
            : "text-white/70 hover:text-[#FFB400] cursor-pointer"
          }`}
      >
        {isDecrementing ? (
          <Loader2 size={iconSize} className="animate-spin" />
        ) : (
          <Minus size={iconSize} />
        )}
      </button>

      <span
        className={`${compact ? "w-6 text-xs font-medium" : "w-7 text-sm"} text-center font-sans text-white transition-opacity ${isDecrementing || isIncrementing ? "opacity-50" : "opacity-100"
          }`}
      >
        {quantity}
      </span>

      <button
        type="button"
        disabled={disableIncrement}
        onClick={onIncrement}
        aria-label="Increase quantity"
        className={`flex ${btnSize} items-center justify-center transition-colors ${isIncrementing
          ? "text-[#FFB400] cursor-wait"
          : disableIncrement
            ? "text-white/25 cursor-not-allowed"
            : "text-white/70 hover:text-[#FFB400] cursor-pointer"
          }`}
      >
        {isIncrementing ? (
          <Loader2 size={iconSize} className="animate-spin" />
        ) : (
          <Plus size={iconSize} />
        )}
      </button>
    </div>
  );
}

function DeleteButton({ isMutating, isDeleting, onDelete, className = "" }) {
  return (
    <button
      type="button"
      disabled={isMutating}
      onClick={onDelete}
      aria-label="Remove item"
      title={isDeleting ? "Removing item..." : "Remove item"}
      className={`transition-colors ${isDeleting
        ? "text-red-400 cursor-wait"
        : isMutating
          ? "text-red-400/30 cursor-not-allowed"
          : "text-red-400 hover:text-red-500 cursor-pointer"
        } ${className}`}
    >
      {isDeleting ? (
        <Loader2 size={16} className="animate-spin" />
      ) : (
        <Trash2 size={16} />
      )}
    </button>
  );
}

function StockBadge({ isOutOfStock, isOverLimit, isLowStock, availableStock }) {
  if (isOutOfStock) {
    return (
      <span className="mt-1.5 inline-block rounded border border-red-500/40 bg-red-500/15 px-2 py-0.5 font-sans text-xs font-semibold text-red-400">
        Out of Stock
      </span>
    );
  }

  if (isOverLimit) {
    return (
      <span className="mt-1.5 inline-block rounded border border-red-500/40 bg-red-500/15 px-2 py-0.5 font-sans text-xs font-semibold text-red-400">
        Only {availableStock} left in stock — reduce quantity
      </span>
    );
  }

  if (isLowStock) {
    return (
      <span className="mt-1.5 inline-block font-sans text-xs font-semibold text-red-400">
        Only {availableStock} left in stock
      </span>
    );
  }

  return null;
}

export default function CartItem({ item }) {
  const { removeCartItem, updateCartQuantity, pendingAction, isMutating } =
    useCart();

  const itemId = String(item.itemId || item.id || "");
  const isThisItemPending = pendingAction?.itemId === itemId;
  const isDecrementing = isThisItemPending && pendingAction?.type === "dec";
  const isIncrementing = isThisItemPending && pendingAction?.type === "inc";
  const isDeleting = isThisItemPending && pendingAction?.type === "delete";

  const {
    availableStock,
    isOutOfStock,
    isOverLimit,
    isAtMax,
    isLowStock,
  } = getCartItemStockState(item);

  const disableDecrement = isMutating || isOutOfStock;
  const disableIncrement = isMutating || isOutOfStock || isAtMax;

  const handleDeleteCartItem = () => {
    if (!itemId || isMutating) return;
    removeCartItem(itemId);
  };

  const handleUpdateQuantity = (delta) => {
    if (!itemId || isMutating || isOutOfStock) return;
    if (delta > 0 && isAtMax) return;

    const newQuantity =
      isOverLimit && delta < 0
        ? availableStock
        : Number(item.quantity || 1) + delta;

    if (newQuantity <= 0) {
      return removeCartItem(itemId);
    }
    updateCartQuantity(itemId, newQuantity, delta > 0 ? "inc" : "dec");
  };

  const inactiveContentClass = isOutOfStock ? "opacity-45" : "";

  return (
    <div
      className={`grid grid-cols-[80px_1fr] gap-3.5 border-b border-white/10 py-5 last:border-none sm:grid-cols-[80px_1fr_100px_120px_110px_130px] sm:items-center sm:gap-6 transition-opacity duration-200 ${isDeleting ? "opacity-50" : "opacity-100"
        }`}
    >
      {/* 1. Thumbnail Column */}
      <img
        src={item.image || `https://picsum.photos/seed/${item.id}/300/380`}
        alt={item.name}
        className={`h-24 w-20 rounded-lg bg-neutral-200 object-cover shadow-sm ${isOutOfStock ? "grayscale opacity-50" : ""
          }`}
      />

      {/* 2. Fluid Content Track: Product Info & Mobile Adaptive Controls */}
      <div className="min-w-0 flex flex-col justify-between">
        {/* Product Title & Mobile Delete Button */}
        <div className="flex items-start justify-between gap-2">
          <div className={`min-w-0 ${inactiveContentClass}`}>
            <h3 className="font-sans text-sm font-medium text-[#F9FAFB] line-clamp-1 sm:text-base">
              {item.name}
            </h3>
            <p className="mt-0.5 font-sans text-xs text-white/50 line-clamp-1">
              Color: {item.color} | Size: {item.size} | {item.type_label}
            </p>
          </div>

          <DeleteButton
            isMutating={isMutating}
            isDeleting={isDeleting}
            onDelete={handleDeleteCartItem}
            className="p-1 sm:hidden"
          />
        </div>

        <StockBadge
          isOutOfStock={isOutOfStock}
          isOverLimit={isOverLimit}
          isLowStock={isLowStock}
          availableStock={availableStock}
        />

        {/* Mobile Price & Discount Badges */}
        <div className={`mt-2 flex flex-wrap items-baseline gap-2 sm:hidden ${inactiveContentClass}`}>
          <span className="font-sans text-sm font-semibold text-[#FFB400]">
            {formatNaira(item.discounted_price)}
          </span>
          {item.percent_discount > 0 && (
            <>
              <span className="font-sans text-xs text-white/40 line-through">
                {formatNaira(item.actual_price)}
              </span>
              <span className="rounded bg-red-600/10 px-1.5 py-0.5 text-[9px] font-bold text-red-600">
                -{Math.round(item.percent_discount)}%
              </span>
            </>
          )}
        </div>

        {/* Mobile Stepper, Subtotal & Total Row */}
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-2 sm:hidden">
          <QuantityStepper
            compact
            quantity={item.quantity}
            disableDecrement={disableDecrement}
            disableIncrement={disableIncrement}
            isDecrementing={isDecrementing}
            isIncrementing={isIncrementing}
            onDecrement={() => handleUpdateQuantity(-1)}
            onIncrement={() => handleUpdateQuantity(1)}
          />

          {/* Mobile Financial Breakdown */}
          <div className={`text-right ${inactiveContentClass}`}>
            <p className="font-sans text-[11px] text-white/50">
              Subtotal:{" "}
              <span className="text-white/80">
                {formatNaira(
                  Number(item.actual_price || item.discounted_price || 0) *
                  Number(item.quantity || 1),
                )}
              </span>
            </p>
            <p className="font-sans text-xs font-semibold text-[#F9FAFB]">
              Total:{" "}
              <span className="text-[#FFB400]">
                {formatNaira(item.item_subtotal_price)}
              </span>
            </p>
          </div>
        </div>

        {/* Wishlist CTA */}
        <button
          type="button"
          className="mt-2.5 flex items-center gap-1.5 font-sans text-xs text-[#FFB400] hover:underline cursor-pointer w-fit"
        >
          <Heart size={13} /> Move to Wishlist
        </button>
      </div>

      {/* 3. Desktop Unit Price (Hidden on Mobile) */}
      <div className={`hidden flex-col items-end sm:flex text-right ${inactiveContentClass}`}>
        <p className="font-sans text-sm font-semibold text-white/80">
          {formatNaira(item.discounted_price)}
        </p>
        {item.percent_discount > 0 && (
          <div className="mt-1 flex items-center gap-1.5 justify-end">
            <span className="font-sans text-xs text-white/40 line-through">
              {formatNaira(item.actual_price)}
            </span>
            <span className="rounded bg-red-600/10 px-1.5 py-0.5 text-[9px] font-bold text-red-600">
              -{Math.round(item.percent_discount)}%
            </span>
          </div>
        )}
      </div>

      {/* 4. Desktop Quantity Controls (Hidden on Mobile) */}
      <div className="hidden justify-center sm:flex">
        <QuantityStepper
          quantity={item.quantity}
          disableDecrement={disableDecrement}
          disableIncrement={disableIncrement}
          isDecrementing={isDecrementing}
          isIncrementing={isIncrementing}
          onDecrement={() => handleUpdateQuantity(-1)}
          onIncrement={() => handleUpdateQuantity(1)}
        />
      </div>

      {/* 5. Desktop Subtotal (Hidden on Mobile) */}
      <div className={`hidden flex-col items-end sm:flex text-right ${inactiveContentClass}`}>
        <p className="font-sans text-sm text-white/70">
          {formatNaira(
            Number(item.actual_price || item.discounted_price || 0) *
            Number(item.quantity || 1),
          )}
        </p>
      </div>

      {/* 6. Desktop Total + Trash Action (Hidden on Mobile) */}
      <div className="hidden items-center justify-end gap-3 sm:flex">
        <p className={`font-sans text-sm font-semibold text-[#F9FAFB] ${inactiveContentClass}`}>
          {formatNaira(item.item_subtotal_price)}
        </p>
        <DeleteButton
          isMutating={isMutating}
          isDeleting={isDeleting}
          onDelete={handleDeleteCartItem}
        />
      </div>
    </div>
  );
}

import {
  Heart,
  Minus,
  Plus,
  Trash2,

} from "lucide-react";


import formatNaira from "../../utils/formatNaira";
import { useCart } from "./CartContext"
import { useState } from "react"; 


export default function CartItem({ item }) {

  const { removeCartItem, updateCartQuantity } = useCart()
  const [isUpdating, setIsUpdating] = useState(false);

  const handleDeleteCartItem = async () => {
    const id = item.id
    if (!id) return;
    await removeCartItem(id)
  }


  const handleUpdateQuantity = async (delta) => {
    const id = item.itemId || item.id;
    if (!id || isUpdating) return; // <-- 3. BLOCK clicks if already updating

    const newQuantity = Number(item.quantity || 1) + delta;
    if (newQuantity <= 0) {
      return handleDeleteCartItem();
    }

    setIsUpdating(true); // Lock
    try {
      await updateCartQuantity(id, newQuantity);
    } catch (err) {
      console.error("Quantity update failed:", err);
    } finally {
      setIsUpdating(false); // Unlock only after request completes
    }
  };


  return (
    <div
      key={item.id}
      className="grid grid-cols-[80px_1fr] gap-3.5 border-b border-white/10 py-5 last:border-none sm:grid-cols-[80px_1fr_100px_120px_110px_130px] sm:items-center sm:gap-6"
    >
      {/* 1. Thumbnail Column */}
      <img
        src={item.image || `https://picsum.photos/seed/${item.id}/300/380`}
        alt={item.name}
        className="h-24 w-20 rounded-lg bg-neutral-200 object-cover shadow-sm"
      />

      {/* 2. Fluid Content Track: Product Info & Mobile Adaptive Controls */}
      <div className="min-w-0 flex flex-col justify-between">
        {/* Product Title & Mobile Delete Button */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-sans text-sm font-medium text-[#F9FAFB] line-clamp-1 sm:text-base">
              {item.name}
            </h3>
            <p className="mt-0.5 font-sans text-xs text-white/50 line-clamp-1">
              Color: {item.color} | Size: {item.size} | {item.type_label}
            </p>
          </div>

          {/* Mobile-Only Delete Action */}
          <button
            type="button"
            onClick={handleDeleteCartItem}
            className="p-1 text-red-400 hover:text-red-500 sm:hidden cursor-pointer"
            title="Remove item"
          >
            <Trash2 size={16} />
          </button>
        </div>

        {/* Mobile Price & Discount Badges */}
        <div className="mt-2 flex flex-wrap items-baseline gap-2 sm:hidden">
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
          {/* Mobile Quantity Stepper */}
          <div className="flex items-center rounded-md border border-white/15 bg-white/[0.02]">
            <button
              type="button"
              onClick={() => handleUpdateQuantity(-1)}
              className="flex h-8 w-8 items-center justify-center text-white/70 hover:text-[#FFB400] cursor-pointer"
            >
              <Minus size={12} />
            </button>
            <span className="w-6 text-center font-sans text-xs font-medium text-white">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => handleUpdateQuantity(1)}
              className="flex h-8 w-8 items-center justify-center text-white/70 hover:text-[#FFB400] cursor-pointer"
            >
              <Plus size={12} />
            </button>
          </div>

          {/* Mobile Financial Breakdown */}
          <div className="text-right">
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
      <div className="hidden flex-col items-end sm:flex text-right">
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
        <div className="flex items-center rounded-md border border-white/15">
          <button
            type="button"
            onClick={() => handleUpdateQuantity(-1)}
            className="flex h-9 w-9 items-center justify-center text-white/70 hover:text-[#FFB400] cursor-pointer"
          >
            <Minus size={13} />
          </button>
          <span className="w-7 text-center font-sans text-sm text-white">
            {item.quantity}
          </span>
          <button
            type="button"
            onClick={() => handleUpdateQuantity(1)}
            className="flex h-9 w-9 items-center justify-center text-white/70 hover:text-[#FFB400] cursor-pointer"
          >
            <Plus size={13} />
          </button>
        </div>
      </div>

      {/* 5. Desktop Subtotal (Hidden on Mobile) */}
      <div className="hidden flex-col items-end sm:flex text-right">
        <p className="font-sans text-sm text-white/70">
          {formatNaira(
            Number(item.actual_price || item.discounted_price || 0) *
            Number(item.quantity || 1),
          )}
        </p>
      </div>

      {/* 6. Desktop Total + Trash Action (Hidden on Mobile) */}
      <div className="hidden items-center justify-end gap-3 sm:flex">
        <p className="font-sans text-sm font-semibold text-[#F9FAFB]">
          {formatNaira(item.item_subtotal_price)}
        </p>
        <button
          type="button"
          onClick={handleDeleteCartItem}
          className="text-red-400 hover:text-red-500 cursor-pointer"
          title="Remove Item"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}

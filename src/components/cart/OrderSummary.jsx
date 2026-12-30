import { useMemo, useState } from "react";
import { ChevronRight, Loader2, Lock } from "lucide-react";
import { useNavigate } from "react-router";

import formatNaira from "../../utils/formatNaira";
import { isAuthenticated } from "../../utils/client";
import { getCartItemStockState } from "../../utils/stock";
import { useCart } from "./CartContext";
import StockModal from "../common/StockModal";

export default function OrderSummary({ summary }) {
  const navigate = useNavigate();
  const { cartItems, isMutating } = useCart();
  const [stockBlockedModalOpen, setStockBlockedModalOpen] = useState(false);

  const isEmpty = !summary?.totalQuantity || summary.totalQuantity === 0;
  const hardDisabled = isEmpty || isMutating;

  // Detect any cart items whose live stock is 0 or below selected quantity
  const invalidStockItems = useMemo(() => {
    if (!Array.isArray(cartItems)) return [];
    return cartItems.reduce((acc, item) => {
      const { isOutOfStock, isOverLimit, availableStock } =
        getCartItemStockState(item);
      if (isOutOfStock || isOverLimit) {
        acc.push({
          id: item.itemId || item.id,
          name: item.name,
          statusText: isOutOfStock
            ? "Out of Stock"
            : `Only ${availableStock} left (in cart: ${item.quantity})`,
        });
      }
      return acc;
    }, []);
  }, [cartItems]);

  const hasStockIssues = invalidStockItems.length > 0;

  const handleProceedToCheckout = () => {
    if (hardDisabled) return;

    // Soft-disabled gate: alert user to resolve out-of-stock / over-limit items
    if (hasStockIssues) {
      setStockBlockedModalOpen(true);
      return;
    }

    if (!isAuthenticated()) {
      navigate("/login", {
        state: {
          from: { pathname: "/checkout" },
          infoMsg: "Please sign in to complete your checkout.",
        },
      });
      return;
    }
    navigate("/checkout");
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#151515] p-6">
      <h2 className="font-display text-lg text-[#FFB400]">Order Summary</h2>

      <div className="mt-4 space-y-3 font-sans text-sm text-white/70">
        <div className="flex items-center justify-between">
          <span>Subtotal ({summary.totalQuantity} items)</span>
          <span className="text-white/90">{formatNaira(summary.subTotal)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Shipping Fee</span>
          <span className="text-white/90">Calculated at Checkout</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Discount</span>
          <span className="font-semibold text-red-500">
            -{formatNaira(summary.totalDiscount)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
        <span className="font-sans text-sm font-semibold text-white">Total</span>
        <span className="font-sans text-xl font-bold text-[#F9FAFB] tabular-nums">
          {formatNaira(summary.totalDiscountedPrice)}
        </span>
      </div>

      <div className="mt-4 rounded-md border border-[#FFB400]/30 bg-[#FFB400]/10 px-4 py-2.5 text-center font-sans text-xs text-[#FFB400]">
        You're saving {formatNaira(summary.totalDiscount)} on this order!
      </div>

      {hasStockIssues && (
        <p className="mt-3 text-center font-sans text-xs font-medium text-red-400">
          Remove out-of-stock items or reduce quantities to proceed.
        </p>
      )}

      <button
        type="button"
        disabled={hardDisabled}
        aria-disabled={hardDisabled || hasStockIssues}
        onClick={handleProceedToCheckout}
        className={`mt-4 flex w-full items-center justify-center gap-2 rounded-md py-3.5 font-sans text-sm font-semibold transition-all duration-200 ${
          hardDisabled || hasStockIssues
            ? "cursor-not-allowed bg-neutral-800 text-neutral-400 border border-white/10"
            : "bg-[#FFB400] text-[#0F0F0F] hover:scale-[1.01] hover:bg-[#FFB400]/90 cursor-pointer"
        }`}
      >
        {isMutating ? (
          <>
            <Loader2 size={16} className="animate-spin" /> Updating Cart...
          </>
        ) : (
          <>
            Proceed to Checkout <ChevronRight size={16} />
          </>
        )}
      </button>

      <p className="mt-3 flex items-center justify-center gap-1.5 font-sans text-[11px] text-white/45">
        <Lock size={11} /> Secure Checkout
      </p>

      <StockModal
        isOpen={stockBlockedModalOpen}
        onClose={() => setStockBlockedModalOpen(false)}
        title="Action Required Before Checkout"
        message="Some items in your bag are out of stock or exceed available inventory. Remove out-of-stock items or reduce quantities using the controls in your cart to continue."
        items={invalidStockItems}
        primaryAction={{
          label: "Review Cart Items",
          onClick: () => setStockBlockedModalOpen(false),
        }}
      />
    </div>
  );
}

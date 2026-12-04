import { ChevronRight, Loader2, Lock } from "lucide-react";

import formatNaira from "../../utils/formatNaira";
import { useNavigate } from "react-router";
import { useCart } from "./CartContext";
import { isAuthenticated } from "../../utils/client";


export default function OrderSummary({ summary }) {

  const navigate = useNavigate()
  const { isMutating } = useCart();
  const isEmpty = !summary?.totalQuantity || summary.totalQuantity === 0;
  const isDisabled = isEmpty || isMutating;

  const handleProceedToCheckout = () => {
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
          <span>
            Subtotal ({summary.totalQuantity} items)
          </span>
          <span className="text-white/90">
            {formatNaira(summary.subTotal)}
          </span>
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
        <span className="font-sans text-sm font-semibold text-white">
          Total
        </span>
        <span className="font-display text-2xl text-[#F9FAFB]">
          {formatNaira(summary.totalDiscountedPrice)}
        </span>
      </div>

      <div className="mt-4 rounded-md border border-[#FFB400]/30 bg-[#FFB400]/10 px-4 py-2.5 text-center font-sans text-xs text-[#FFB400]">
        You're saving {formatNaira(summary.totalDiscount)} on
        this order!
      </div>

      <button
        type="button"
        disabled={isDisabled}
        onClick={handleProceedToCheckout}
        className={`mt-4 flex w-full items-center justify-center gap-2 rounded-md py-3.5 font-sans text-sm font-semibold transition-all duration-200 ${
          isDisabled
            ? "cursor-not-allowed bg-neutral-800 text-neutral-500"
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
    </div>
  );
}

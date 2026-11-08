import { ChevronRight, Lock } from "lucide-react";

import formatNaira from "../../utils/formatNaira";

export default function OrderSummary({ data }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#151515] p-6">
      <h2 className="font-display text-lg text-[#FFB400]">Order Summary</h2>

      <div className="mt-4 space-y-3 font-sans text-sm text-white/70">
        <div className="flex items-center justify-between">
          <span>
            Subtotal ({data?.cart_summary?.total_item_quantity} items)
          </span>
          <span className="text-white/90">
            {formatNaira(data?.cart_summary?.cart_total_actual_price)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Shipping Fee</span>
          <span className="text-white/90">Calculated at Checkout</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Discount</span>
          <span className="font-semibold text-red-500">
            -{formatNaira(data?.cart_summary?.cart_total_discount)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
        <span className="font-sans text-sm font-semibold text-white">
          Total
        </span>
        <span className="font-display text-2xl text-[#F9FAFB]">
          {formatNaira(data?.cart_summary?.cart_total_discounted_price)}
        </span>
      </div>

      <div className="mt-4 rounded-md border border-[#FFB400]/30 bg-[#FFB400]/10 px-4 py-2.5 text-center font-sans text-xs text-[#FFB400]">
        You're saving {formatNaira(data?.cart_summary?.cart_total_discount)} on
        this order!
      </div>

      <button
        type="button"
        className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#FFB400] py-3.5 font-sans text-sm font-semibold text-[#0F0F0F] transition-all duration-200 hover:scale-[1.01] hover:bg-[#FFB400]/90"
      >
        Proceed to Checkout <ChevronRight size={16} />
      </button>

      <p className="mt-3 flex items-center justify-center gap-1.5 font-sans text-[11px] text-white/45">
        <Lock size={11} /> Secure Checkout
      </p>
    </div>
  );
}

import { Check, Truck } from "lucide-react";
import { Link } from "react-router";
import formatNaira from "../../utils/formatNaira";


export default function ConfirmationView({ orderResult, onReturnToCatalog }) {
  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-[#151515] p-6 sm:p-10 text-center shadow-2xl">
      <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#FFB400] text-[#0F0F0F] shadow-lg shadow-[#FFB400]/30 animate-in fade-in zoom-in duration-300">
        <Check size={40} className="stroke-[3]" />
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-block rounded-full border border-[#FFB400]/40 bg-[#FFB400]/10 px-4 py-1 font-sans text-xs font-semibold text-[#FFB400]">
          Order #{orderResult.orderId}
        </span>
        {orderResult.dateCreated && (
          <span className="inline-block rounded-full border border-white/15 bg-white/5 px-3 py-1 font-sans text-xs text-white/70">
            {orderResult.dateCreated}
          </span>
        )}
      </div>

      <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F9FAFB]">
        Thank You for Your Order!
      </h2>

      {orderResult.message && (
        <p className="mt-2 font-sans text-xs font-medium text-emerald-400">
          {orderResult.message}
        </p>
      )}

      <p className="mx-auto mt-3 max-w-md font-sans text-sm text-white/70">
        {orderResult.email ? (
          <>
            We&apos;ve received your order and sent a confirmation receipt to{" "}
            <strong className="text-[#FFB400]">{orderResult.email}</strong>. Our
            master tailors are already preparing your luxury pieces.
          </>
        ) : (
          "We've received your order and sent your confirmation receipt by email. Our master tailors are already preparing your luxury pieces."
        )}
      </p>

      <div className="mt-8 rounded-xl border border-white/10 bg-[#1A1A1A] p-6 text-left">
        <div className="grid gap-5 sm:grid-cols-2 text-xs">
          <div>
            <span className="font-sans uppercase tracking-wider text-white/40">
              Shipping Destination
            </span>
            <p className="mt-1.5 text-sm font-semibold text-white">
              {[orderResult.first_name, orderResult.last_name]
                .filter(Boolean)
                .join(" ") || "Marvelam Valued Client"}
            </p>
            {[orderResult.delivery_address, orderResult.city, orderResult.state]
              .filter(Boolean)
              .length > 0 && (
              <p className="mt-0.5 text-white/70">
                {[
                  orderResult.delivery_address,
                  orderResult.city,
                  orderResult.state,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            )}
            {orderResult.phone_number && (
              <p className="mt-0.5 text-white/70">{orderResult.phone_number}</p>
            )}
          </div>

          <div>
            <span className="font-sans uppercase tracking-wider text-white/40">
              Delivery &amp; Payment
            </span>
            <p className="mt-1.5 text-sm font-semibold text-white">
              {orderResult.deliveryMethodLabel || "Standard Delivery"}
            </p>
            <p className="mt-0.5 text-white/70">
              Payment Method: {orderResult.paymentMethodLabel || "Paystack"}
            </p>
            <p className="mt-2 font-sans text-base font-bold text-[#FFB400] tabular-nums">
              {orderResult.isPaid ? "Total Paid" : "Total Due"}:{" "}
              {formatNaira(orderResult.total)}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          to="/track"
          state={{
            trackingId: orderResult.trackingId || orderResult.orderId,
            orderNumber: orderResult.orderId,
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-7 py-3.5 font-sans text-sm font-semibold text-[#0F0F0F] shadow-md shadow-[#FFB400]/20 transition-all hover:scale-[1.02] sm:w-auto"
        >
          <Truck size={16} /> Track Order
        </Link>

        <button
          type="button"
          onClick={onReturnToCatalog}
          className="w-full rounded-xl border border-white/15 px-7 py-3.5 font-sans text-sm font-semibold text-white/80 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] cursor-pointer sm:w-auto"
        >
          Continue Shopping
        </button>

        <Link
          to="/account/orders"
          className="w-full rounded-xl border border-white/15 px-7 py-3.5 font-sans text-sm font-semibold text-white/80 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] sm:w-auto"
        >
          Order History
        </Link>
      </div>
    </div>
  );
}

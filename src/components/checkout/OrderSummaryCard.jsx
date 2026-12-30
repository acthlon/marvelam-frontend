import { useState } from "react";
import { ChevronDown, ChevronRight, ChevronUp, Lock, ShoppingBag } from "lucide-react";
import formatNaira from "../../utils/formatNaira";
import { PaymentBadges } from "../common/PaymentGatewayBadge";


function SummaryTotals({
  totalQuantity,
  subtotal,
  bagDiscount,
  deliveryFee,
  hasDeliverySelected = false,
  total,
  appliedWallet = 0,
  remainingToPay = total,
}) {
  const hasWalletApplied = appliedWallet > 0;

  return (
    <>
      <div className="mt-4 space-y-3 font-sans text-sm text-white/70">
        <div className="flex items-center justify-between">
          <span>
            Subtotal ({totalQuantity} {totalQuantity === 1 ? "item" : "items"})
          </span>
          <span className="text-white/90">{formatNaira(subtotal)}</span>
        </div>

        <div className="flex items-center justify-between">
          <span>Shipping Fee</span>
          {!hasDeliverySelected ? (
            <span className="text-xs text-white/45">Select delivery method</span>
          ) : (
            <span className="text-white/90">
              {deliveryFee === 0 ? "Free" : formatNaira(deliveryFee)}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between">
          <span>Discount</span>
          <span className="font-semibold text-red-500">
            -{formatNaira(bagDiscount)}
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-2.5 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between">
          <span className="font-sans text-sm font-semibold text-white">
            {hasWalletApplied ? "Order Total" : "Total"}
          </span>
          <span
            className={
              hasWalletApplied
                ? "font-sans text-sm font-semibold text-white/90 tabular-nums"
                : "font-sans text-xl font-bold text-[#F9FAFB] tabular-nums"
            }
          >
            {formatNaira(total)}
          </span>
        </div>

        {hasWalletApplied && (
          <>
            <div className="flex items-center justify-between font-sans text-sm">
              <span className="text-white/70">Atelier Wallet Applied</span>
              <span className="font-semibold text-[#FFB400]">
                -{formatNaira(appliedWallet)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 pt-2.5">
              <span className="font-sans text-sm font-semibold text-white">
                {remainingToPay === 0 ? "Remaining to Pay" : "Pay Now"}
              </span>
              <span className="font-sans text-xl font-bold text-[#F9FAFB] tabular-nums">
                {formatNaira(remainingToPay)}
              </span>
            </div>
          </>
        )}
      </div>

      {bagDiscount > 0 && (
        <div className="mt-4 rounded-md border border-white/10 bg-white/[0.03] px-4 py-2.5 text-center font-sans text-xs text-white/75">
          You&apos;re saving{" "}
          <span className="font-semibold text-emerald-400">
            {formatNaira(bagDiscount)}
          </span>{" "}
          on this order!
        </div>
      )}
    </>
  );
}

export function MobileOrderSummaryAccordion({
  totalQuantity,
  subtotal,
  bagDiscount,
  deliveryFee,
  hasDeliverySelected = false,
  total,
  appliedWallet = 0,
  remainingToPay = total,
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="mb-6 rounded-xl border border-white/10 bg-[#151515] lg:hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between px-4 py-3.5 text-left cursor-pointer"
      >
        <span className="flex items-center gap-2 font-sans text-xs font-semibold text-white/90">
          <ShoppingBag size={15} className="text-white/60" />
          <span>
            {isOpen ? "Hide" : "Show"} Order Summary ({totalQuantity}{" "}
            {totalQuantity === 1 ? "item" : "items"})
          </span>
          {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </span>
        <span className="font-sans text-base font-bold text-white tabular-nums">
          {formatNaira(appliedWallet > 0 ? remainingToPay : total)}
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-white/10 px-4 pb-4">
          <SummaryTotals
            totalQuantity={totalQuantity}
            subtotal={subtotal}
            bagDiscount={bagDiscount}
            deliveryFee={deliveryFee}
            hasDeliverySelected={hasDeliverySelected}
            total={total}
            appliedWallet={appliedWallet}
            remainingToPay={remainingToPay}
          />
        </div>
      )}
    </div>
  );
}

export function MobileStickyCheckoutBar({
  total,
  appliedWallet = 0,
  remainingToPay = total,
  isFullWalletPayment = false,
  onPlaceOrder,
  isSubmitting,
  disabled,
}) {
  const hasWalletApplied = appliedWallet > 0;
  const displayDue = hasWalletApplied ? remainingToPay : total;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0F0F0F]/95 px-4 py-3 backdrop-blur-md lg:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <div>
          <p className="font-sans text-[10px] uppercase tracking-wider text-white/50">
            {isFullWalletPayment
              ? "Paid via Wallet"
              : hasWalletApplied
                ? "Remaining Due"
                : "Total"}
          </p>
          <p className="font-sans text-lg font-bold text-white tabular-nums">
            {isFullWalletPayment ? formatNaira(appliedWallet) : formatNaira(displayDue)}
          </p>
        </div>

        <button
          type="button"
          disabled={disabled || isSubmitting}
          onClick={onPlaceOrder}
          className="flex max-w-[220px] flex-1 items-center justify-center gap-2 rounded-md bg-[#FFB400] px-4 py-3 font-sans text-xs font-semibold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#0F0F0F] border-t-transparent" />
              Processing...
            </>
          ) : (
            <>
              {isFullWalletPayment ? "Pay with Wallet" : "Place Order"}{" "}
              <ChevronRight size={15} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default function OrderSummaryCard({
  totalQuantity,
  subtotal,
  bagDiscount,
  deliveryFee,
  hasDeliverySelected = false,
  total,
  appliedWallet = 0,
  remainingToPay = total,
  isFullWalletPayment = false,
  onPlaceOrder,
  isSubmitting = false,
  disabled = false,
  errorMessage = "",
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#151515] p-6">
      <h2 className="font-display text-xl font-medium text-[#F9FAFB]">
        Order Summary
      </h2>

      <SummaryTotals
        totalQuantity={totalQuantity}
        subtotal={subtotal}
        bagDiscount={bagDiscount}
        deliveryFee={deliveryFee}
        hasDeliverySelected={hasDeliverySelected}
        total={total}
        appliedWallet={appliedWallet}
        remainingToPay={remainingToPay}
      />

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 font-sans text-xs leading-relaxed text-red-400"
        >
          {errorMessage}
        </div>
      )}

      <button
        type="button"
        disabled={disabled || isSubmitting || totalQuantity === 0}
        onClick={onPlaceOrder}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-[#FFB400] py-3.5 font-sans text-sm font-semibold text-[#0F0F0F] transition-all duration-200 hover:scale-[1.01] hover:bg-[#FFB400]/90 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
      >
        {isSubmitting ? (
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#0F0F0F] border-t-transparent" />
            Securing Your Order...
          </span>
        ) : (
          <>
            {isFullWalletPayment
              ? `Pay ${formatNaira(appliedWallet)} with Wallet`
              : appliedWallet > 0
                ? `Place Order • Pay ${formatNaira(remainingToPay)}`
                : "Place Order"}{" "}
            <ChevronRight size={16} />
          </>
        )}
      </button>

      <p className="mt-3 flex items-center justify-center gap-1.5 font-sans text-[11px] text-white/45">
        <Lock size={11} /> Secure Checkout
      </p>

      <div className="mt-4 flex items-center justify-center gap-1.5">
        <PaymentBadges />
      </div>
    </div>
  );
}

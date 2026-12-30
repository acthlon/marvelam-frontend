
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Loader2,
  PauseCircle,
  RotateCcw,
  Truck,
  Wallet,
} from "lucide-react";
import { Link } from "react-router";
import formatNaira from "../../utils/formatNaira";
import {
  extractPaymentAmounts,
  extractPaymentErrorMessage,
  submitOverpaymentResolution,
} from "../../utils/paymentCallback";


// SECTION 1: RESOLUTION STATE HELPER

// What this does: Maps persisted backend discrepancy or resolution fields to UI state.
// In simple English: Checks if the buyer already picked "Wallet" or "Refund" so we don't ask twice.

function resolveInitialOverpaymentStatus(data = {}) {
  if (data?.overpayment_resolution) return data.overpayment_resolution;
  const gap = String(data?.payment_discrepancy || "").toUpperCase();
  if (gap === "CREDITED_TO_WALLET") return "WALLET_CREDITED";
  if (gap === "REFUND_REQUESTED" || gap === "REFUNDED") return "REFUND_REQUESTED";
  return null;
}


// SECTION 2: DISCREPANCY CALLBACK COMPONENT

// What this does: Renders the UNDERPAID (ON_HOLD) or OVERPAID (CONFIRMED) callback screen.
// In simple English: Either explains a remaining balance is needed before tailoring starts,
// or celebrates a confirmed order while letting the buyer claim their overpayment surplus.

export default function DiscrepancyCallbackView({
  mode,
  data = {},
  onCompleteBalance,
  isReinitializing = false,
  actionError = "",
}) {
  const { totalAmount, amountPaid, remaining, excess } = extractPaymentAmounts(data);
  const orderNumber = data?.order_number || data?.order_id || "N/A";
  const trackingId = data?.tracking_id || orderNumber;

  const [resolutionStatus, setResolutionStatus] = useState(() =>
    resolveInitialOverpaymentStatus(data)
  );
  const [isProcessingResolution, setIsProcessingResolution] = useState(false);
  const [resolutionFeedback, setResolutionFeedback] = useState("");
  const [resolutionError, setResolutionError] = useState("");

  const handleResolution = async (type) => {
    if (isProcessingResolution || resolutionStatus) return;
    setResolutionError("");
    setResolutionFeedback("");
    setIsProcessingResolution(true);
    try {
      const result = await submitOverpaymentResolution({
        type,
        orderNumber,
      });
      setResolutionStatus(result.status);
      if (type === "WALLET") {
        const credited = result.creditedAmount || excess;
        setResolutionFeedback(
          result.alreadyCredited
            ? `Your surplus of ${formatNaira(credited)} was already credited to your Atelier Wallet (Balance: ${formatNaira(result.walletBalance)}).`
            : `${formatNaira(credited)} was successfully credited to your Atelier Wallet. Updated balance: ${formatNaira(result.walletBalance)}.`
        );
      } else {
        setResolutionFeedback(
          `Refund request for ${formatNaira(excess)} has been submitted.`
        );
      }
    } catch (err) {
      setResolutionError(
        extractPaymentErrorMessage(
          err,
          type === "WALLET"
            ? "Unable to credit your wallet right now. Please try again."
            : "Unable to submit your refund request right now. Please try again."
        )
      );
    } finally {
      setIsProcessingResolution(false);
    }
  };

  if (mode === "UNDERPAID") {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-amber-500/35 bg-[#151515] p-6 text-center shadow-2xl sm:p-10">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/15 text-amber-400">
          <PauseCircle size={40} />
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-1 font-sans text-xs font-semibold text-amber-300">
            Order On Hold &bull; Remaining Balance Due
          </span>
          <span className="inline-block rounded-full border border-white/15 bg-white/5 px-3 py-1 font-sans text-xs font-semibold text-white/80">
            Order #{orderNumber}
          </span>
        </div>

        <h1 className="font-display text-3xl font-semibold text-[#F9FAFB] sm:text-4xl">
          Partial Payment Received
        </h1>

        <p className="mx-auto mt-3 max-w-lg font-sans text-sm leading-relaxed text-white/75">
          We safely received{" "}
          <strong className="text-white">{formatNaira(amountPaid)}</strong> toward
          your order. Because the full total is not yet cleared, your order is{" "}
          <strong className="text-amber-300">On Hold</strong> and will not be
          confirmed or packed until the remaining balance is paid.
        </p>

        {/* Financial Ledger Breakdown */}
        <div className="mt-7 grid gap-3 rounded-xl border border-white/10 bg-[#1A1A1A] p-5 text-left sm:grid-cols-3">
          <div>
            <span className="font-sans text-[11px] uppercase tracking-wider text-white/45">
              Order Total
            </span>
            <p className="mt-1 font-sans text-lg font-bold text-white tabular-nums">
              {formatNaira(totalAmount)}
            </p>
          </div>
          <div>
            <span className="font-sans text-[11px] uppercase tracking-wider text-white/45">
              Amount Paid
            </span>
            <p className="mt-1 font-sans text-lg font-bold text-emerald-400 tabular-nums">
              {formatNaira(amountPaid)}
            </p>
          </div>
          <div>
            <span className="font-sans text-[11px] uppercase tracking-wider text-amber-300/80">
              Remaining Balance
            </span>
            <p className="mt-1 font-sans text-lg font-bold text-amber-400 tabular-nums">
              {formatNaira(remaining)}
            </p>
          </div>
        </div>

        {actionError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-left font-sans text-xs text-red-300"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-400" />
            <span>{actionError}</span>
          </div>
        )}

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            disabled={isReinitializing}
            onClick={onCompleteBalance}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-7 py-3.5 font-sans text-sm font-bold text-[#0F0F0F] shadow-md shadow-[#FFB400]/20 transition-all hover:bg-[#FFB400]/90 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer sm:w-auto"
          >
            {isReinitializing ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Redirecting to Paystack...</span>
              </>
            ) : (
              <>
                <CreditCard size={16} />
                <span>Complete Remaining Balance ({formatNaira(remaining)})</span>
              </>
            )}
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

  // OVERPAID -> Order is 100% CONFIRMED and fulfillment is released (NOT ON_HOLD)
  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-500/35 bg-[#151515] p-6 text-center shadow-2xl sm:p-10">
      <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-400/40">
        <CheckCircle2 size={40} />
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-4 py-1 font-sans text-xs font-semibold text-emerald-300">
          Order Confirmed &bull; Fulfillment Released
        </span>
        <span className="inline-block rounded-full border border-white/15 bg-white/5 px-3 py-1 font-sans text-xs font-semibold text-white/80">
          Order #{orderNumber}
        </span>
      </div>

      <h1 className="font-display text-3xl font-semibold text-[#F9FAFB] sm:text-4xl">
        Order Confirmed &mdash; Surplus Detected
      </h1>

      <p className="mx-auto mt-3 max-w-lg font-sans text-sm leading-relaxed text-white/75">
        Your order is <strong className="text-emerald-300">confirmed</strong> and
        our atelier has already begun preparing it (not on hold). A confirmation
        receipt and overpayment notice have been sent to your email.
      </p>

      {/* Financial Ledger Breakdown */}
      <div className="mt-7 grid gap-3 rounded-xl border border-white/10 bg-[#1A1A1A] p-5 text-left sm:grid-cols-3">
        <div>
          <span className="font-sans text-[11px] uppercase tracking-wider text-white/45">
            Order Total
          </span>
          <p className="mt-1 font-sans text-lg font-bold text-white tabular-nums">
            {formatNaira(totalAmount)}
          </p>
        </div>
        <div>
          <span className="font-sans text-[11px] uppercase tracking-wider text-white/45">
            Amount Paid
          </span>
          <p className="mt-1 font-sans text-lg font-bold text-white tabular-nums">
            {formatNaira(amountPaid)}
          </p>
        </div>
        <div>
          <span className="font-sans text-[11px] uppercase tracking-wider text-emerald-300/80">
            Excess Paid
          </span>
          <p className="mt-1 font-sans text-lg font-bold text-emerald-400 tabular-nums">
            +{formatNaira(excess)}
          </p>
        </div>
      </div>

      {/* Inline Overpayment Resolution Controls (matching OrderHistory.jsx) */}
      <div className="mt-6 rounded-xl border border-emerald-500/25 bg-gradient-to-r from-emerald-950/30 via-[#181818] to-[#181818] p-5 text-left">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-sans text-xs font-bold uppercase tracking-wider text-emerald-400">
              Choose How to Handle Your Surplus
            </p>
            <p className="mt-1 font-sans text-xs text-white/70">
              Apply your{" "}
              <strong className="text-emerald-300">{formatNaira(excess)}</strong>{" "}
              surplus as store wallet credit or request a bank refund.
            </p>
          </div>

          {!resolutionStatus ? (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isProcessingResolution}
                onClick={() => handleResolution("WALLET")}
                className="flex items-center gap-1.5 rounded-lg bg-[#FFB400] px-3.5 py-2 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 disabled:opacity-50 cursor-pointer"
              >
                {isProcessingResolution ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Wallet size={13} />
                    <span>Add to Wallet Balance</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isProcessingResolution}
                onClick={() => handleResolution("REFUND")}
                className="flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3.5 py-2 font-sans text-xs font-semibold text-emerald-300 transition-all hover:border-emerald-400 hover:bg-emerald-500/20 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Request Refund</span>
              </button>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 shrink-0">
              <CheckCircle2 size={14} />
              <span>
                {resolutionStatus === "WALLET_CREDITED"
                  ? "Surplus Added to Wallet Balance"
                  : "Refund Request Pending Approval"}
              </span>
            </div>
          )}
        </div>

        {resolutionError && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
          >
            <AlertCircle size={14} className="mt-0.5 shrink-0 text-red-400" />
            <span>{resolutionError}</span>
          </div>
        )}

        {resolutionFeedback && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white/80">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={14} className="shrink-0 text-white/70" />
              <span>{resolutionFeedback}</span>
            </div>
            {resolutionStatus === "WALLET_CREDITED" && (
              <Link
                to="/account?tab=wallet"
                className="font-sans text-[11px] font-semibold text-[#FFB400] hover:underline"
              >
                View Wallet
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          to="/track"
          state={{
            trackingId,
            orderNumber,
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-7 py-3.5 font-sans text-sm font-semibold text-[#0F0F0F] shadow-md shadow-[#FFB400]/20 transition-all hover:scale-[1.02] sm:w-auto"
        >
          <Truck size={16} /> Track Order
        </Link>

        <Link
          to="/account/orders"
          className="w-full rounded-xl border border-white/15 px-7 py-3.5 font-sans text-sm font-semibold text-white/80 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] sm:w-auto"
        >
          Order History
        </Link>

        <Link
          to="/ready-made"
          className="w-full rounded-xl border border-white/15 px-7 py-3.5 font-sans text-sm font-semibold text-white/70 transition-colors hover:border-white/35 hover:text-white sm:w-auto"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

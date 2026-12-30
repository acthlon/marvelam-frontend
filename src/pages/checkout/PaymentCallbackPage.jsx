
// ARCHITECTURE: Reads only ?reference= (fallback trxref=), calls idempotent
//               Verify JSON API, and renders exactly 1 view per BE-ADR-007.

import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import {
  AlertCircle,
  AlertTriangle,
  Clock,
  CreditCard,
  Loader2,
  RefreshCw,
  RotateCcw,
  SearchX,
  ShieldAlert,
  XCircle,
} from "lucide-react";

import ConfirmationView from "../../components/checkout/ConfirmationView";
import DiscrepancyCallbackView from "../../components/checkout/DiscrepancyCallbackView";
import PriorPaymentStrip from "../../components/checkout/PriorPaymentStrip";
import apiClient, { ENDPOINTS, isAuthenticated } from "../../utils/client";
import formatNaira from "../../utils/formatNaira";
import {
  extractPaymentAmounts,
  extractPaymentErrorMessage,
  reinitializeOrderPayment,
  resolveCallbackView,
} from "../../utils/paymentCallback";

const MAX_POLL_ATTEMPTS = 6;
const POLL_INTERVAL_MS = 5000;

// SECTION 1: SHARED CALLBACK CARD SHELL
// What this does: Provides a single dark-luxury card layout for non-success callback states.
// In simple English: One uniform frame so pending, failed, cancelled, and error screens share consistent styling.

function CallbackStatusCard({
  borderClass = "border-white/10",
  iconBgClass = "bg-white/10 text-white",
  icon: Icon,
  badgeText,
  badgeClass = "border-white/15 bg-white/5 text-white/80",
  orderNumber,
  title,
  children,
}) {
  return (
    <div
      className={`mx-auto max-w-2xl rounded-2xl border bg-[#151515] p-6 text-center shadow-2xl sm:p-10 ${borderClass}`}
    >
      <div
        className={`mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full ${iconBgClass}`}
      >
        <Icon size={38} />
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
        {badgeText && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1 font-sans text-xs font-semibold ${badgeClass}`}
          >
            {badgeText}
          </span>
        )}
        {orderNumber && (
          <span className="inline-block rounded-full border border-white/15 bg-white/5 px-3 py-1 font-sans text-xs font-semibold text-white/80">
            Order #{orderNumber}
          </span>
        )}
      </div>

      <h1 className="font-display text-3xl font-semibold text-[#F9FAFB] sm:text-4xl">
        {title}
      </h1>

      {children}
    </div>
  );
}

// SECTION 2: CONFIRMATION PAYLOAD MAPPER
// What this does: Maps backend Verify JSON fields into ConfirmationView's prop contract.
// In simple English: Translates the verification receipt into the exact card layout ConfirmationView expects.

function mapVerifyToConfirmationResult(data = {}) {
  const shipping = data.shipping_address_snapshot || {};
  const { totalAmount, amountPaid } = extractPaymentAmounts(data);

  return {
    orderId: data.order_number || data.order_id || "Confirmed",
    trackingId: data.tracking_id || data.order_number || data.order_id,
    message: data.message || "Payment verified and order confirmed.",
    dateCreated: data.date_created || "",
    email: data.email || shipping.email || "",
    first_name: shipping.first_name || data.first_name || "",
    last_name: shipping.last_name || data.last_name || "",
    delivery_address: shipping.delivery_address || "",
    city: shipping.city || "",
    state: shipping.state || "",
    phone_number: shipping.phone_number || "",
    deliveryMethodLabel: data.delivery_method_name || "Standard Delivery",
    paymentMethodLabel: data.payment_method_name || "Paystack",
    total: amountPaid > 0 ? amountPaid : totalAmount,
    isPaid: true,
  };
}

// SECTION 3: PAYMENT CALLBACK STATE MACHINE PAGE
// What this does: Verifies ?reference= with the backend, handles bounded polling,
// auth preservation, and renders exactly one state-machine view.
// In simple English: The front desk that checks with Paystack/Django whether your payment cleared and guides your next step.

export default function PaymentCallbackPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const reference =
    searchParams.get("reference") || searchParams.get("trxref") || "";
  const authenticated = isAuthenticated();

  const [statusLoading, setStatusLoading] = useState(() =>
    Boolean(reference && authenticated)
  );
  const [verifyData, setVerifyData] = useState(null);
  const [verifyError, setVerifyError] = useState(null);
  const [isManualChecking, setIsManualChecking] = useState(false);
  const [pollAttempts, setPollAttempts] = useState(0);
  const [pollExhausted, setPollExhausted] = useState(false);
  const [isReinitializing, setIsReinitializing] = useState(false);
  const [reinitError, setReinitError] = useState("");

  // 1. Initial idempotent verification on mount / ?reference= change
  useEffect(() => {
    if (!reference || !authenticated) return;

    let ignore = false;

    apiClient
      .get(ENDPOINTS.PAYMENT_VERIFY, { params: { reference } })
      .then((response) => {
        if (ignore) return;
        setVerifyData(response?.data?.data || response?.data || {});
        setVerifyError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setVerifyError(err);
      })
      .finally(() => {
        if (!ignore) setStatusLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [reference, authenticated]);

  // Reset frozen retry button spinner if browser restores this page from bfcache
  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted) setIsReinitializing(false);
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  const rawView = resolveCallbackView({
    reference,
    data: verifyData,
    error: verifyError,
    isAuthValid: authenticated,
  });

  // Pre-flight unauthenticated arrival with ?reference= must route to login preserving ?reference=
  const view =
    reference && !authenticated ? "AUTH_REQUIRED" : rawView;

  const loginRedirectTarget = `${location.pathname}${location.search}`;

  // 2. Preserve ?reference= string in location.state.from on AUTH_REQUIRED
  useEffect(() => {
    if (statusLoading) return;
    if (view === "AUTH_REQUIRED") {
      navigate("/login", {
        state: {
          from: loginRedirectTarget,
          infoMsg: "Please sign in to verify your payment.",
        },
        replace: true,
      });
    }
  }, [statusLoading, view, navigate, loginRedirectTarget]);

  // 3. Bounded auto-poll for PENDING states (every 5s x 6 = 30s max)
  useEffect(() => {
    if (statusLoading || view !== "PENDING" || pollExhausted || !reference) {
      return;
    }
    if (pollAttempts >= MAX_POLL_ATTEMPTS) return;

    let cancelled = false;
    const timerId = setTimeout(async () => {
      try {
        const response = await apiClient.get(ENDPOINTS.PAYMENT_VERIFY, {
          params: { reference },
        });
        if (cancelled) return;
        const payload = response?.data?.data || response?.data || {};
        setVerifyData(payload);
        setVerifyError(null);

        const nextAttempt = pollAttempts + 1;
        setPollAttempts(nextAttempt);
        const nextView = resolveCallbackView({
          reference,
          data: payload,
          error: null,
          isAuthValid: isAuthenticated(),
        });
        if (nextView === "PENDING" && nextAttempt >= MAX_POLL_ATTEMPTS) {
          setPollExhausted(true);
        }
      } catch (err) {
        if (cancelled) return;
        setVerifyError(err);
      }
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }, [statusLoading, view, pollAttempts, pollExhausted, reference]);

  // 4. Manual verification button (PENDING & VERIFY_ERROR)
  const handleCheckStatusAgain = useCallback(async () => {
    if (!reference || isManualChecking) return;
    setIsManualChecking(true);
    setReinitError("");
    try {
      const response = await apiClient.get(ENDPOINTS.PAYMENT_VERIFY, {
        params: { reference },
      });
      setVerifyData(response?.data?.data || response?.data || {});
      setVerifyError(null);
    } catch (err) {
      setVerifyError(err);
    } finally {
      setIsManualChecking(false);
    }
  }, [reference, isManualChecking]);

  // 5. Single-click payment retry / remaining-balance settlement
  const handleRetryPayment = useCallback(async () => {
    const orderId = verifyData?.order_id || verifyData?.order?.id;
    if (!orderId || isReinitializing) {
      if (!orderId) {
        setReinitError(
          "We could not locate the order ID for this payment. Please complete payment from Order History."
        );
      }
      return;
    }

    setReinitError("");
    setIsReinitializing(true);
    try {
      const result = await reinitializeOrderPayment({
        orderId,
        methodCode: verifyData?.payment_method_name || "PAYSTACK",
      });
      if (result.action === "CALLBACK") {
        setIsReinitializing(false);
        navigate(result.callbackPath, { replace: true });
        return;
      }
      window.location.assign(result.authorizationUrl);
    } catch (err) {
      setIsReinitializing(false);
      setReinitError(
        extractPaymentErrorMessage(
          err,
          "Unable to initialize a new payment link right now. Please try again."
        )
      );
    }
  }, [verifyData, isReinitializing, navigate]);

  const { amountPaid, remaining, hasPriorPartialPayment } =
    extractPaymentAmounts(verifyData || {});
  const orderNumber = verifyData?.order_number || "";
  const gatewayReason =
    verifyData?.reason || verifyData?.failure_reason || "";

  const retryButtonLabel = hasPriorPartialPayment
    ? `Pay Remaining Balance (${formatNaira(remaining)})`
    : "Retry Payment";

  const renderRetryError = () =>
    reinitError ? (
      <div
        role="alert"
        className="mt-5 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-left font-sans text-xs text-red-300"
      >
        <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-400" />
        <span>{reinitError}</span>
      </div>
    ) : null;

  return (
    <div className="min-h-screen bg-[#0F0F0F] font-sans text-white antialiased">
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-8 sm:pt-14">
        {statusLoading ? (
          <div className="mx-auto flex min-h-[45vh] max-w-xl flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#151515] p-10 text-center">
            <Loader2 size={32} className="animate-spin text-[#FFB400]" />
            <h1 className="mt-4 font-display text-2xl font-semibold text-[#F9FAFB]">
              Verifying Your Payment...
            </h1>
            <p className="mt-2 font-sans text-sm text-white/65">
              Please hold on while we confirm your transaction directly with our
              payment gateway.
            </p>
          </div>
        ) : view === "AUTH_REQUIRED" ? (
          <div className="mx-auto flex min-h-[40vh] max-w-lg flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#151515] p-10 text-center">
            <Loader2 size={28} className="animate-spin text-[#FFB400]" />
            <h1 className="mt-4 font-display text-2xl font-semibold text-[#F9FAFB]">
              Sign In Required
            </h1>
            <p className="mt-2 font-sans text-sm text-white/65">
              Redirecting you to sign in while preserving your payment
              reference...
            </p>
            <Link
              to="/login"
              state={{ from: loginRedirectTarget }}
              className="mt-6 rounded-xl bg-[#FFB400] px-6 py-3 font-sans text-xs font-bold text-[#0F0F0F] hover:bg-[#FFB400]/90"
            >
              Continue to Sign In
            </Link>
          </div>
        ) : view === "SUCCESS" ? (
          <ConfirmationView
            orderResult={mapVerifyToConfirmationResult(verifyData)}
            onReturnToCatalog={() => navigate("/ready-made")}
          />
        ) : view === "UNDERPAID" || view === "OVERPAID" ? (
          <DiscrepancyCallbackView
            key={`${reference}-${view}`}
            mode={view}
            data={verifyData}
            onCompleteBalance={handleRetryPayment}
            isReinitializing={isReinitializing}
            actionError={reinitError}
          />
        ) : view === "PENDING" ? (
          <CallbackStatusCard
            borderClass="border-amber-500/30"
            iconBgClass="border border-amber-500/40 bg-amber-500/15 text-amber-400"
            icon={Clock}
            badgeText="Awaiting Bank Settlement"
            badgeClass="border-amber-500/40 bg-amber-500/10 text-amber-300"
            orderNumber={orderNumber}
            title="Payment Still Processing"
          >
            <p className="mx-auto mt-3 max-w-lg font-sans text-sm leading-relaxed text-white/75">
              {pollExhausted
                ? "Your bank transfer or card authorization is taking a little longer than usual. We will email you as soon as it clears, or you can check Order History anytime."
                : "Your bank is still confirming this payment. We are automatically checking for updates — please do not pay again."}
            </p>

            {!pollExhausted && (
              <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 font-sans text-xs text-white/65">
                <Loader2 size={13} className="animate-spin text-[#FFB400]" />
                Auto-checking status ({pollAttempts}/{MAX_POLL_ATTEMPTS})...
              </p>
            )}

            <PriorPaymentStrip amountPaid={amountPaid} remaining={remaining} />
            {renderRetryError()}

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                disabled={isManualChecking}
                onClick={handleCheckStatusAgain}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-7 py-3.5 font-sans text-sm font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 disabled:opacity-60 cursor-pointer sm:w-auto"
              >
                {isManualChecking ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Checking Status...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw size={16} />
                    <span>Check Status Again</span>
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

            {pollExhausted && (
              <div className="mt-6 border-t border-white/10 pt-5">
                <p className="font-sans text-xs text-white/55">
                  Closed the gateway before completing authorization? Only start
                  a new attempt if you confirmed your bank did not debit you.
                </p>
                <button
                  type="button"
                  disabled={isReinitializing}
                  onClick={handleRetryPayment}
                  className="mt-3 inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 px-5 py-2.5 font-sans text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/20 disabled:opacity-60 cursor-pointer"
                >
                  {isReinitializing ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Checking &amp; Redirecting...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard size={14} />
                      <span>
                        {hasPriorPartialPayment
                          ? `Not Debited? Pay Remaining Balance (${formatNaira(remaining)})`
                          : "Not Debited? Start a New Payment"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}
          </CallbackStatusCard>
        ) : view === "FAILED" ? (
          <CallbackStatusCard
            borderClass="border-red-500/30"
            iconBgClass="border border-red-500/40 bg-red-500/15 text-red-400"
            icon={XCircle}
            badgeText="Payment Declined"
            badgeClass="border-red-500/40 bg-red-500/10 text-red-300"
            orderNumber={orderNumber}
            title="Payment Could Not Be Completed"
          >
            <p className="mx-auto mt-3 max-w-lg font-sans text-sm leading-relaxed text-white/75">
              {gatewayReason
                ? `Gateway message: ${gatewayReason}`
                : "Your bank or card issuer declined this transaction. Your order has been saved so you can safely try again."}
            </p>

            <PriorPaymentStrip amountPaid={amountPaid} remaining={remaining} />
            {renderRetryError()}

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                disabled={isReinitializing}
                onClick={handleRetryPayment}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-7 py-3.5 font-sans text-sm font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 disabled:opacity-60 cursor-pointer sm:w-auto"
              >
                {isReinitializing ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Redirecting...</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={16} />
                    <span>{retryButtonLabel}</span>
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
          </CallbackStatusCard>
        ) : view === "CANCELLED" ? (
          <CallbackStatusCard
            borderClass="border-white/15"
            iconBgClass="border border-white/15 bg-white/10 text-white/80"
            icon={AlertTriangle}
            badgeText="Checkout Cancelled"
            badgeClass="border-white/20 bg-white/5 text-white/75"
            orderNumber={orderNumber}
            title="Payment Cancelled — You Were Not Charged"
          >
            <p className="mx-auto mt-3 max-w-lg font-sans text-sm leading-relaxed text-white/75">
              You cancelled the payment window before authorization completed.
              No charge was made for this attempt, and your order is waiting
              whenever you are ready.
            </p>

            <PriorPaymentStrip amountPaid={amountPaid} remaining={remaining} />
            {renderRetryError()}

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                disabled={isReinitializing}
                onClick={handleRetryPayment}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-7 py-3.5 font-sans text-sm font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 disabled:opacity-60 cursor-pointer sm:w-auto"
              >
                {isReinitializing ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Redirecting...</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={16} />
                    <span>
                      {hasPriorPartialPayment
                        ? `Pay Remaining Balance (${formatNaira(remaining)})`
                        : "Complete Payment"}
                    </span>
                  </>
                )}
              </button>

              <Link
                to="/checkout"
                className="w-full rounded-xl border border-white/15 px-7 py-3.5 font-sans text-sm font-semibold text-white/80 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] sm:w-auto"
              >
                Back to Checkout
              </Link>
            </div>
          </CallbackStatusCard>
        ) : view === "REVERSED" ? (
          <CallbackStatusCard
            borderClass="border-amber-500/30"
            iconBgClass="border border-amber-500/40 bg-amber-500/15 text-amber-400"
            icon={RotateCcw}
            badgeText="Transaction Reversed"
            badgeClass="border-amber-500/40 bg-amber-500/10 text-amber-300"
            orderNumber={orderNumber}
            title="Payment Reversed by Bank"
          >
            <p className="mx-auto mt-3 max-w-lg font-sans text-sm leading-relaxed text-white/75">
              Your bank or payment processor reversed this transaction and
              returned the funds, so the order has not been confirmed yet.
              {gatewayReason ? ` (${gatewayReason})` : ""}
            </p>

            <PriorPaymentStrip amountPaid={amountPaid} remaining={remaining} />
            {renderRetryError()}

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                disabled={isReinitializing}
                onClick={handleRetryPayment}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-7 py-3.5 font-sans text-sm font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 disabled:opacity-60 cursor-pointer sm:w-auto"
              >
                {isReinitializing ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Redirecting...</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={16} />
                    <span>{retryButtonLabel}</span>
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
          </CallbackStatusCard>
        ) : view === "VERIFY_ERROR" ? (
          <CallbackStatusCard
            borderClass="border-amber-500/30"
            iconBgClass="border border-amber-500/40 bg-amber-500/15 text-amber-400"
            icon={ShieldAlert}
            badgeText="Verification Delayed"
            badgeClass="border-amber-500/40 bg-amber-500/10 text-amber-300"
            orderNumber={orderNumber}
            title="We Couldn't Confirm Your Payment Yet"
          >
            <p className="mx-auto mt-3 max-w-lg font-sans text-sm leading-relaxed text-white/75">
              We had trouble reaching our verification server.{" "}
              <strong className="text-amber-300">
                If you were debited, do NOT pay again.
              </strong>{" "}
              Tap retry verification below or check your Order History in a few
              moments.
            </p>

            <PriorPaymentStrip amountPaid={amountPaid} remaining={remaining} />
            {renderRetryError()}

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                disabled={isManualChecking}
                onClick={handleCheckStatusAgain}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-7 py-3.5 font-sans text-sm font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 disabled:opacity-60 cursor-pointer sm:w-auto"
              >
                {isManualChecking ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw size={16} />
                    <span>Retry Verification</span>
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
          </CallbackStatusCard>
        ) : (
          <CallbackStatusCard
            borderClass="border-white/15"
            iconBgClass="border border-white/15 bg-white/10 text-white/70"
            icon={SearchX}
            badgeText="Reference Unavailable"
            title="Payment Reference Not Found"
          >
            <p className="mx-auto mt-3 max-w-lg font-sans text-sm leading-relaxed text-white/75">
              {reference
                ? "We could not find a matching payment under your signed-in account. Signed in with a different account? Check your Order History or switch accounts."
                : "No payment reference was provided in this callback link."}
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/account/orders"
                className="w-full rounded-xl bg-[#FFB400] px-7 py-3.5 font-sans text-sm font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 sm:w-auto"
              >
                Order History
              </Link>

              <Link
                to="/ready-made"
                className="w-full rounded-xl border border-white/15 px-7 py-3.5 font-sans text-sm font-semibold text-white/80 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] sm:w-auto"
              >
                Continue Shopping
              </Link>
            </div>
          </CallbackStatusCard>
        )}
      </main>
    </div>
  );
}

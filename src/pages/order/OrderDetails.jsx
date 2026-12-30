import { useEffect, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  CreditCard,
  Download,
  FileText,
  Loader2,
  Lock,
  MapPin,
  Package,
  PauseCircle,
  Phone,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Wallet,
} from "lucide-react";

import {
  formatMethodLabel,
  formatOrderDate,
  getOrderCategory,
  resolveCatalogItemPath,
  resolveOrderDetailsRedirectNotice,
  resolveOrderOverpaymentStatus,
} from "../../components/order/orderHelpers";
import {
  InvoiceModal,
  OrderRedirectNotice,
  StatusBadge,
} from "../../components/order/OrderSharedUI";
import { useOrderRedirectNotice } from "../../components/order/useOrderRedirectNotice";
import apiClient, { ENDPOINTS, isAuthenticated } from "../../utils/client";
import formatNaira from "../../utils/formatNaira";
import {
  extractPaymentAmounts,
  extractPaymentErrorMessage,
  isCashOnDeliveryMethod,
  reinitializeOrderPayment,
  submitOverpaymentResolution,
} from "../../utils/paymentCallback";
import { focusRing, theme } from "../../utils/theme";



function OrderDetailsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading order details"
      className="animate-pulse space-y-6"
    >

      <div className={`rounded-2xl border p-6 sm:p-8 ${theme.card}`}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <div className="h-3 w-44 rounded-full bg-white/10" />
            <div className="h-9 w-64 rounded-lg bg-white/10" />
            <div className="flex flex-wrap gap-3 pt-1">
              <div className="h-6 w-32 rounded-full bg-white/5" />
              <div className="h-6 w-28 rounded-full bg-white/5" />
              <div className="h-6 w-40 rounded-full bg-white/5" />
            </div>
          </div>
          <div className="space-y-2 lg:text-right">
            <div className="h-3 w-24 rounded-full bg-white/10 lg:ml-auto" />
            <div className="h-10 w-44 rounded-lg bg-[#FFB400]/15 lg:ml-auto" />
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3 border-t border-white/10 pt-5">
          <div className="h-10 w-40 rounded-xl bg-white/10" />
          <div className="h-10 w-36 rounded-xl bg-white/5" />
          <div className="h-10 w-36 rounded-xl bg-white/5" />
        </div>
      </div>


      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-6 lg:col-span-8">
          <div className={`h-44 rounded-2xl border p-6 ${theme.card}`} />
          <div className={`space-y-4 rounded-2xl border p-6 ${theme.card}`}>
            <div className="h-5 w-48 rounded bg-white/10" />
            <div className="h-28 rounded-xl bg-[#1A1A1A]" />
            <div className="h-28 rounded-xl bg-[#1A1A1A]" />
          </div>
        </div>
        <div className="space-y-6 lg:col-span-4">
          <div className={`h-80 rounded-2xl border p-6 ${theme.card}`} />
          <div className={`h-56 rounded-2xl border p-6 ${theme.card}`} />
        </div>
      </div>
    </div>
  );
}

function CopyCodeButton({ value, copyKey, copiedKey, onCopy, label }) {
  if (!value) return null;
  const isCopied = copiedKey === copyKey;

  return (
    <button
      type="button"
      onClick={() => onCopy(value, copyKey)}
      aria-label={`Copy ${label || value}`}
      title={`Copy ${label || value}`}
      className={`inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[11px] text-white/75 transition-colors hover:border-[#FFB400]/50 hover:text-[#FFB400] ${focusRing}`}
    >
      <span className="max-w-[180px] truncate">{value}</span>
      {isCopied ? (
        <Check size={12} className="shrink-0 text-[#FFB400]" />
      ) : (
        <Copy size={11} className="shrink-0 text-white/45" />
      )}
    </button>
  );
}



function OrderedPiecesCard({ items = [] }) {
  const totalPieceCount = items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 1),
    0
  );

  return (
    <section className={`rounded-2xl border p-6 ${theme.card}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
        <div>

          <h2 className="mt-1 font-display text-2xl font-semibold text-[#F9FAFB]">
            Ordered Items
          </h2>
        </div>
        <span className="rounded-full border border-white/10 bg-[#1A1A1A] px-3 py-1 font-sans text-xs font-medium text-white/75">
          {totalPieceCount} {totalPieceCount === 1 ? "Piece" : "Pieces"} &bull;{" "}
          {items.length} {items.length === 1 ? "Line" : "Lines"}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="py-10 text-center">
          <ShoppingBag size={30} className="mx-auto text-white/25" />
          <p className={`mt-2 font-sans text-xs ${theme.muted}`}>
            No itemized pieces were attached to this order record.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {items.map((item, idx) => {
            const qty = Number(item.quantity) || 1;
            const unitPrice = parseFloat(item.unit_price) || 0;
            const subTotal = parseFloat(item.sub_total) || unitPrice * qty;
            const itemDiscount = parseFloat(item.total_discount) || 0;
            const lineTotal =
              parseFloat(item.total_amount) ||
              Math.max(0, subTotal - itemDiscount);

            const isMaterial = String(item.model_name || "")
              .toLowerCase()
              .includes("material");
            const collectionTag = isMaterial
              ? "Luxury Textile"
              : "Ready-Made Couture";
            const catalogPath = resolveCatalogItemPath(item);

            const variantSize = item.variant_details?.size;
            const variantColor = item.variant_details?.color;

            const thumbnail = (
              <img
                src={
                  item.image ||
                  `https://picsum.photos/seed/${item.id || idx}/160/200`
                }
                alt={item.name || "Marvelam Ordered Piece"}
                onError={(e) => {
                  e.currentTarget.src =
                    "https://picsum.photos/seed/marvelam/160/200";
                }}
                className="h-24 w-20 shrink-0 rounded-xl border border-white/10 bg-neutral-900 object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            );

            return (
              <article
                key={item.id || idx}
                className="group flex flex-col gap-4 rounded-xl border border-white/10 bg-[#1A1A1A] p-4 transition-colors hover:border-white/20 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-4">
                  {catalogPath ? (
                    <Link
                      to={catalogPath}
                      className={`shrink-0 rounded-xl ${focusRing}`}
                    >
                      {thumbnail}
                    </Link>
                  ) : (
                    thumbnail
                  )}

                  <div className="min-w-0 space-y-1.5">
                    {/* Collection & SKU Chips */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#FFB400]/25 bg-[#FFB400]/10 px-2.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-[#FFB400]">
                        {collectionTag}
                      </span>
                      {item.sku && (
                        <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-white/55">
                          SKU: {item.sku}
                        </span>
                      )}
                    </div>

                    {/* Piece Name */}
                    {catalogPath ? (
                      <Link
                        to={catalogPath}
                        className={`block font-display text-lg font-semibold leading-snug text-white transition-colors hover:text-[#FFB400] ${focusRing}`}
                      >
                        {item.name || "Marvelam Bespoke Piece"}
                      </Link>
                    ) : (
                      <h3 className="font-display text-lg font-semibold leading-snug text-white">
                        {item.name || "Marvelam Bespoke Piece"}
                      </h3>
                    )}

                    {/* Optional Variant Chips + Unit Math */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-xs text-white/55">
                      <span className="tabular-nums">
                        Qty: <strong className="text-white/85">{qty}</strong>{" "}
                        &times; {formatNaira(unitPrice)}
                      </span>
                      {variantSize && (
                        <span>
                          &bull; Size:{" "}
                          <strong className="text-white/85">
                            {variantSize}
                          </strong>
                        </span>
                      )}
                      {variantColor && (
                        <span>
                          &bull; Color:{" "}
                          <strong className="text-white/85">
                            {variantColor}
                          </strong>
                        </span>
                      )}
                    </div>

                    {catalogPath && (
                      <div className="pt-0.5">
                        <Link
                          to={catalogPath}
                          className={`inline-flex items-center gap-1 font-sans text-[11px] font-semibold text-white/65 transition-colors hover:text-[#FFB400] ${focusRing}`}
                        >
                          <span>View in Showroom</span>
                          <ArrowUpRight size={12} />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right-Aligned Tabular Pricing */}
                <div className="flex items-center justify-between border-t border-white/5 pt-3 sm:flex-col sm:items-end sm:justify-center sm:border-t-0 sm:pt-0">
                  <span className="font-sans text-[11px] text-white/40 sm:hidden">
                    Line Total
                  </span>
                  <div className="text-right">
                    {itemDiscount > 0 && (
                      <div className="mb-1 flex items-center justify-end gap-2">
                        <span className="font-sans text-[11px] text-white/35 line-through tabular-nums">
                          {formatNaira(subTotal)}
                        </span>
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-sans text-[10px] font-semibold text-emerald-300 tabular-nums">
                          -{formatNaira(itemDiscount)}
                        </span>
                      </div>
                    )}
                    <p className="font-sans text-lg font-bold text-[#FFB400] tabular-nums">
                      {formatNaira(lineTotal)}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}



export default function OrderDetails() {
  const { orderNumber } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const copyTimerRef = useRef(null);

  // Remembers exact pagination/query path when arriving from OrderHistory (e.g. /account/orders?page=2)
  const returnToPath = location.state?.returnTo || "/account/orders";

  const [fetchNonce, setFetchNonce] = useState(0);
  const authenticated = isAuthenticated();

  // Latches ?status=already_paid or ?error=gateway_unavailable from underpayment email redirects
  // and strips the query param via { replace: true } once authenticated.
  const { notice: redirectNotice, dismissNotice: dismissRedirectNotice } =
    useOrderRedirectNotice({
      searchParams,
      setSearchParams,
      resolveNotice: resolveOrderDetailsRedirectNotice,
      canStripUrl: authenticated,
    });
  const activeRequestKey =
    orderNumber && authenticated ? `${orderNumber}::${fetchNonce}` : "";

  // Keyed async fetch state avoids synchronous setState inside useEffect (React 19 strict hook rule)
  const [fetchState, setFetchState] = useState({
    key: "",
    order: null,
    errorState: null,
  });

  const [showInvoice, setShowInvoice] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");

  // Payment & Overpayment interactive recovery states
  const [isStartingPayment, setIsStartingPayment] = useState(false);
  const [paymentActionError, setPaymentActionError] = useState("");
  const [isProcessingOverpayment, setIsProcessingOverpayment] = useState(false);
  const [overpaymentFeedback, setOverpaymentFeedback] = useState("");
  const [overpaymentError, setOverpaymentError] = useState("");

  // Reset payment spinner if user navigates back from Paystack via browser bfcache
  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted) setIsStartingPayment(false);
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Fetch single order details from Django backend (O(1) network roundtrip)
  useEffect(() => {
    if (!orderNumber || !authenticated) return undefined;

    let ignore = false;
    const currentKey = `${orderNumber}::${fetchNonce}`;

    apiClient
      .get(ENDPOINTS.ORDER_DETAILS(encodeURIComponent(orderNumber)))
      .then((response) => {
        if (ignore) return;
        setFetchState({
          key: currentKey,
          order: response?.data || null,
          errorState: null,
        });
      })
      .catch((err) => {
        if (ignore) return;
        const status = err?.response?.status;
        let nextError;

        if (status === 401 || status === 403 || !isAuthenticated()) {
          nextError = {
            type: "AUTH",
            message:
              "Your session has expired. Please sign in to view this private order details.",
          };
        } else if (status === 404) {
          nextError = {
            type: "NOT_FOUND",
            message: `We could not find an order matching "#${orderNumber}" under your account.`,
          };
        } else {
          nextError = {
            type: "GENERAL",
            message: extractPaymentErrorMessage(
              err,
              "Unable to retrieve your order details right now. Please try again."
            ),
          };
        }

        setFetchState({
          key: currentKey,
          order: null,
          errorState: nextError,
        });
      });

    return () => {
      ignore = true;
    };
  }, [orderNumber, authenticated, fetchNonce]);

  const loading = Boolean(
    activeRequestKey && fetchState.key !== activeRequestKey
  );
  const order =
    fetchState.key === activeRequestKey ? fetchState.order : null;
  const errorState = !orderNumber
    ? {
        type: "NOT_FOUND",
        message: "No order reference was provided in the address.",
      }
    : !authenticated
      ? {
          type: "AUTH",
          message:
            "Please sign in to your Marvelam account to inspect this order details.",
        }
      : fetchState.key === activeRequestKey
        ? fetchState.errorState
        : null;

  const handleCopyText = async (text, key) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(String(text));
      setCopiedKey(key);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? "" : prev));
      }, 2000);
    } catch {
      // Clipboard API unavailable in non-secure contexts
    }
  };

  const handleCompletePayment = async () => {
    if (!order?.id || isStartingPayment) return;
    setPaymentActionError("");
    setIsStartingPayment(true);
    try {
      const result = await reinitializeOrderPayment({
        orderId: order.id,
        methodCode: order.payment_method_name || "PAYSTACK",
      });
      if (result.action === "CALLBACK") {
        setIsStartingPayment(false);
        navigate(result.callbackPath);
        return;
      }
      window.location.assign(result.authorizationUrl);
    } catch (err) {
      setIsStartingPayment(false);
      setPaymentActionError(
        extractPaymentErrorMessage(
          err,
          "Unable to initialize payment for this order. Please try again."
        )
      );
    }
  };

  const handleResolveOverpayment = async (resolutionType) => {
    if (!order || isProcessingOverpayment) return;
    setOverpaymentError("");
    setOverpaymentFeedback("");
    setIsProcessingOverpayment(true);

    try {
      const result = await submitOverpaymentResolution({
        type: resolutionType,
        orderNumber: order.order_number || order.id,
      });

      const nextDiscrepancy =
        result.paymentDiscrepancy ||
        (resolutionType === "WALLET"
          ? "CREDITED_TO_WALLET"
          : "REFUND_REQUESTED");

      setFetchState((prev) =>
        prev.order
          ? {
              ...prev,
              order: { ...prev.order, payment_discrepancy: nextDiscrepancy },
            }
          : prev
      );

      if (resolutionType === "WALLET") {
        const credited =
          result.creditedAmount ||
          parseFloat(order.excess_amount) ||
          0;
        setOverpaymentFeedback(
          result.alreadyCredited
            ? `Surplus of ${formatNaira(credited)} was already credited to your  Wallet.`
            : `${formatNaira(credited)} has been credited to your  Wallet. Updated balance: ${formatNaira(result.walletBalance)}.`
        );
      } else {
        setOverpaymentFeedback(
          "Your surplus refund request has been logged with our treasury team."
        );
      }
    } catch (err) {
      setOverpaymentError(
        extractPaymentErrorMessage(
          err,
          "Unable to process your surplus resolution right now. Please try again."
        )
      );
    } finally {
      setIsProcessingOverpayment(false);
    }
  };

  // Derived Financial & Metadata Values (computed safely when order is loaded)
  const items = order?.orderitems || order?.items || [];
  const category = order ? getOrderCategory(order) : "Processing";
  const resolutionStatus = order ? resolveOrderOverpaymentStatus(order) : null;

  const displayOrderNumber =
    order?.order_number || orderNumber || "N/A";

  const subtotalAmount =
    parseFloat(order?.sub_total_amount) ||
    items.reduce((sum, item) => {
      const qty = Number(item.quantity) || 1;
      return (
        sum +
        (parseFloat(item.sub_total) ||
          (parseFloat(item.unit_price) || 0) * qty)
      );
    }, 0);

  const shippingFee = parseFloat(order?.shipping_fee) || 0;
  const totalDiscount = parseFloat(order?.total_discount) || 0;
  const grandTotal =
    parseFloat(order?.total_amount) ||
    Math.max(0, subtotalAmount + shippingFee - totalDiscount);

  const {
    amountPaid,
    remaining: remainingBalance,
    excess: extraPaymentAmount,
    walletAmountPaid,
  } = extractPaymentAmounts({
    ...order,
    total_amount: grandTotal,
  });

  const isCashOnDelivery = isCashOnDeliveryMethod({
    code: order?.payment_method_name,
  });
  const isUnderpaidHold =
    String(order?.payment_discrepancy || "").toUpperCase().trim() ===
      "UNDERPAID" ||
    (amountPaid > 0 && remainingBalance > 0 && !isCashOnDelivery);

  const address = order?.shipping_address_snapshot || {};
  const recipientName =
    `${address.first_name || ""} ${address.last_name || ""}`.trim() ||
    "Marvelam Client";
  const streetLine = address.delivery_address || address.address || "";
  const cityStateCountry = [address.city, address.state, address.country]
    .filter(Boolean)
    .join(", ");

  const totalItemQuantity =
    Number(order?.total_items) ||
    items.reduce((sum, i) => sum + (Number(i.quantity) || 1), 0);

  // Determine clear human-readable settlement caption beneath the grand total
  let settlementCaption = "Total Order Value";
  if (isCashOnDelivery && amountPaid <= 0) {
    settlementCaption = "Payable upon Delivery";
  } else if (walletAmountPaid > 0 && amountPaid >= grandTotal && grandTotal > 0) {
    settlementCaption =
      walletAmountPaid >= grandTotal
        ? "Settled in Full via  Wallet"
        : "Settled via Split Tender (Wallet + Gateway)";
  } else if (amountPaid >= grandTotal && grandTotal > 0) {
    settlementCaption = "Verified & Settled in Full";
  } else if (remainingBalance > 0) {
    settlementCaption = `Balance Due: ${formatNaira(remainingBalance)}`;
  }

  return (
    <div className={`min-h-screen font-sans antialiased ${theme.page}`}>
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
        {/* Top Back Link & Breadcrumb Bar */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-white/50"
          >
            <Link to="/" className="transition-colors hover:text-[#FFB400]">
              Home
            </Link>
            <ChevronRight size={13} className="shrink-0" />
            <Link
              to="/account"
              className="transition-colors hover:text-[#FFB400]"
            >
              My Account
            </Link>
            <ChevronRight size={13} className="shrink-0" />
            <Link
              to={returnToPath}
              className="transition-colors hover:text-[#FFB400]"
            >
              Order History
            </Link>
            <ChevronRight size={13} className="shrink-0" />
            <span className="font-sans font-semibold text-[#FFB400]">
              #{displayOrderNumber}
            </span>
          </nav>

          <Link
            to={returnToPath}
            className={`inline-flex items-center gap-1.5 self-start rounded-full border border-white/15 bg-[#151515] px-3.5 py-1.5 font-sans text-xs font-medium text-white/80 transition-colors hover:border-[#FFB400]/50 hover:text-[#FFB400] sm:self-auto ${focusRing}`}
          >
            <ArrowLeft size={13} />
            <span>Back to Order History</span>
          </Link>
        </div>

        {/* Dismissible Underpayment Email Redirect Notice (?status=already_paid / ?error=gateway_unavailable) */}
        <OrderRedirectNotice
          notice={redirectNotice}
          onDismiss={dismissRedirectNotice}
          className="mb-6"
        />

        {/* ─── STATE 1: LOADING SKELETON ─── */}
        {loading ? (
          <OrderDetailsSkeleton />
        ) : errorState ? (
          /* ─── STATE 2: AUTH / 404 / NETWORK RECOVERY ─── */
          <section
            role="alert"
            className={`mx-auto max-w-xl rounded-2xl border p-8 text-center shadow-xl sm:p-10 ${theme.card}`}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#FFB400]/30 bg-[#FFB400]/10 text-[#FFB400]">
              {errorState.type === "AUTH" ? (
                <Lock size={20} />
              ) : errorState.type === "NOT_FOUND" ? (
                <Package size={20} />
              ) : (
                <AlertCircle size={20} className="text-red-400" />
              )}
            </div>

            <h1 className="mt-4 font-display text-3xl font-semibold text-white">
              {errorState.type === "AUTH"
                ? "Private Order details"
                : errorState.type === "NOT_FOUND"
                  ? "Order details Not Found"
                  : "Unable to Load Order"}
            </h1>

            <p className="mx-auto mt-2 max-w-md font-sans text-sm leading-relaxed text-white/60">
              {errorState.message}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {errorState.type === "AUTH" && (
                <Link
                  to="/login"
                  state={{
                    from: `${location.pathname}${location.search}`,
                    infoMsg: "Sign in to view your order details.",
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl bg-[#FFB400] px-5 py-2.5 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 ${focusRing}`}
                >
                  <span>Sign In to Continue</span>
                </Link>
              )}

              {errorState.type === "GENERAL" && (
                <button
                  type="button"
                  onClick={() => setFetchNonce((n) => n + 1)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#FFB400] px-5 py-2.5 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 ${focusRing}`}
                >
                  <RefreshCw size={14} />
                  <span>Try Again</span>
                </button>
              )}

              <Link
                to={returnToPath}
                className={`inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-2.5 font-sans text-xs font-semibold text-white/80 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] ${focusRing}`}
              >
                <span>Return to Order History</span>
              </Link>
            </div>
          </section>
        ) : order ? (

          <div className="space-y-6">
           
            <header
              className={`relative overflow-hidden rounded-2xl border p-6 shadow-xl shadow-black/40 sm:p-8 ${theme.card}`}
            >
              {/* Restrained luxury gold top hairline accent */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FFB400]/45 to-transparent"
              />

              <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FFB400]">
                      
                      <span>Order Details</span>
                    </span>
                    <StatusBadge category={category} size="md" />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="font-sans text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-3xl">
                      Order #{displayOrderNumber}
                    </h1>
                    {/* <CopyCodeButton
                      value={displayOrderNumber}
                      copyKey="order_number"
                      copiedKey={copiedKey}
                      onCopy={handleCopyText}
                      label="order number"
                    /> */}
                  </div>

                  {/* Metadata Chips Row */}
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 font-sans text-xs text-white/60">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={13} className="text-[#FFB400]/80" />
                      <span>
                        Placed{" "}
                        <strong className="font-medium text-white/90">
                          {formatOrderDate(order.ordered_day || order.created_at)}
                        </strong>
                      </span>
                    </span>

                    {order.delivered_day && (
                      <span className="inline-flex items-center gap-1.5 text-emerald-300">
                        <CheckCircle2 size={13} />
                        <span>
                          Delivered{" "}
                          <strong>{formatOrderDate(order.delivered_day)}</strong>
                        </span>
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1.5">
                      <Package size={13} className="text-[#FFB400]/80" />
                      <span>
                        <strong className="font-medium text-white/90">
                          {totalItemQuantity}
                        </strong>{" "}
                        {totalItemQuantity === 1 ? "Piece" : "Pieces"}
                      </span>
                    </span>

                    {order.tracking_id && (
                      <span className="inline-flex items-center gap-2">
                        <span className="text-white/45">Waybill:</span>
                        <CopyCodeButton
                          value={order.tracking_id}
                          copyKey="tracking_id"
                          copiedKey={copiedKey}
                          onCopy={handleCopyText}
                          label="tracking ID"
                        />
                      </span>
                    )}
                  </div>
                </div>

                {/* Grand Total Display */}
                <div className="rounded-xl border border-white/10 bg-[#1A1A1A]/80 px-5 py-4 lg:min-w-[240px] lg:text-right">
                  <p className="font-sans text-[11px] font-medium uppercase tracking-wider text-white/45">
                    Order Grand Total
                  </p>
                  <p className="mt-1 font-sans text-2xl font-bold text-[#FFB400] tabular-nums sm:text-3xl">
                    {formatNaira(grandTotal)}
                  </p>
                  <p className="mt-1 font-sans text-[11px] text-white/60">
                    {settlementCaption}
                  </p>
                </div>
              </div>

              {/* Primary details Action Bar */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                <div className="flex flex-wrap items-center gap-2.5">
                  {order.tracking_id && category !== "Awaiting Payment" && (
                    <Link
                      to={`/track?tracking_id=${encodeURIComponent(order.tracking_id)}`}
                      state={{
                        trackingId: order.tracking_id,
                        orderNumber: order.order_number,
                      }}
                      className={`inline-flex items-center gap-2 rounded-xl bg-[#FFB400] px-4 py-2.5 font-sans text-xs font-bold text-[#0F0F0F] shadow-md shadow-[#FFB400]/15 transition-all hover:scale-[1.01] hover:bg-[#FFB400]/90 ${focusRing}`}
                    >
                      <Truck size={14} />
                      <span>Track Live Shipment</span>
                    </Link>
                  )}

                  {category !== "Cancelled" &&
                    category !== "Failed" &&
                    category !== "Awaiting Payment" && (
                      <button
                        type="button"
                        onClick={() => setShowInvoice(true)}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-4 py-2.5 font-sans text-xs font-semibold text-white/85 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] ${focusRing}`}
                      >
                        <Download size={14} />
                        <span>Official Invoice</span>
                      </button>
                    )}

                  <Link
                    to="/ready-made"
                    className={`inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 font-sans text-xs font-semibold text-white/75 transition-colors hover:border-white/35 hover:text-white ${focusRing}`}
                  >
                    <ShoppingBag size={14} />
                    <span>Continue Shopping</span>
                  </Link>
                </div>

                <Link
                  to="/support"
                  className={`inline-flex items-center gap-1.5 font-sans text-xs font-medium text-white/55 transition-colors hover:text-[#FFB400] ${focusRing}`}
                >
                  <span>Need Assistance with this Order?</span>
                  <ChevronRight size={13} />
                </Link>
              </div>
            </header>

            {/* 1. Awaiting Payment Recovery Banner */}
            {category === "Awaiting Payment" && (
              <section className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3 text-amber-200">
                    <CreditCard size={18} className="mt-0.5 shrink-0 text-amber-400" />
                    <div className="space-y-1 font-sans text-xs leading-relaxed">
                      <p className="font-bold uppercase tracking-wider text-amber-300">
                        Awaiting Payment Confirmation
                      </p>
                      <p className="text-amber-100/85">
                        {walletAmountPaid > 0 && remainingBalance > 0 ? (
                          <>
                            Your  Wallet covered{" "}
                            <strong className="text-white">
                              {formatNaira(walletAmountPaid)}
                            </strong>
                            . Settle the remaining{" "}
                            <strong className="text-amber-200">
                              {formatNaira(remainingBalance)}
                            </strong>{" "}
                            to release your pieces into fulfillment.
                          </>
                        ) : (
                          "Your selection is reserved and awaiting payment settlement before our master  begins preparation."
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {order.payment_reference && (
                      <Link
                        to={`/payment/callback?reference=${encodeURIComponent(order.payment_reference)}`}
                        className={`inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3.5 py-2.5 font-sans text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/20 ${focusRing}`}
                      >
                        <RefreshCw size={13} />
                        <span>Already Paid? Verify Status</span>
                      </Link>
                    )}

                    {order.can_retry_payment !== false && (
                      <button
                        type="button"
                        disabled={isStartingPayment}
                        onClick={handleCompletePayment}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FFB400] px-4 py-2.5 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 disabled:opacity-60 ${focusRing}`}
                      >
                        {isStartingPayment ? (
                          <>
                            <Loader2 size={14} className="animate-spin" />
                            <span>Redirecting...</span>
                          </>
                        ) : (
                          <>
                            <CreditCard size={14} />
                            <span>Complete Payment</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {paymentActionError && (
                  <p role="alert" className="mt-3 font-sans text-xs text-red-300">
                    {paymentActionError}
                  </p>
                )}
              </section>
            )}

            {/* 2. On Hold (Underpaid Balance Due OR  Verification Hold) */}
            {category === "On Hold" && (
              <section className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3 text-amber-200">
                    <PauseCircle size={18} className="mt-0.5 shrink-0 text-amber-400" />
                    <div className="space-y-1 font-sans text-xs leading-relaxed">
                      <p className="font-bold uppercase tracking-wider text-amber-300">
                        {isUnderpaidHold
                          ? "Order On Hold — Remaining Balance Due"
                          : "Order On Hold —  Verification"}
                      </p>
                      {isUnderpaidHold ? (
                        <p className="text-amber-100/85">
                          We recorded{" "}
                          <strong className="text-white">
                            {formatNaira(amountPaid)}
                          </strong>{" "}
                          towards this order. Please complete the remaining{" "}
                          <strong className="text-amber-200">
                            {formatNaira(remainingBalance)}
                          </strong>{" "}
                          to release dispatch.
                        </p>
                      ) : (
                        <p className="text-amber-100/85">
                          This order is awaiting bespoke measurement confirmation or fabric
                          allocation before proceeding to tailoring.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {isUnderpaidHold && (
                      <button
                        type="button"
                        disabled={isStartingPayment}
                        onClick={handleCompletePayment}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FFB400] px-4 py-2.5 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 disabled:opacity-60 ${focusRing}`}
                      >
                        {isStartingPayment ? (
                          <>
                            <Loader2 size={14} className="animate-spin" />
                            <span>Redirecting...</span>
                          </>
                        ) : (
                          <>
                            <CreditCard size={14} />
                            <span>Settle Remaining Balance</span>
                          </>
                        )}
                      </button>
                    )}

                    <Link
                      to="/support"
                      className={`inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3.5 py-2.5 font-sans text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/20 ${focusRing}`}
                    >
                      <span>Contact Concierge</span>
                    </Link>
                  </div>
                </div>

                {paymentActionError && (
                  <p role="alert" className="mt-3 font-sans text-xs text-red-300">
                    {paymentActionError}
                  </p>
                )}
              </section>
            )}

            {/* 3. Unclaimed Overpayment Resolution Banner */}
            {category === "Overpayment" && (
              <section className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/40 via-[#151515] to-[#151515] p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                        <Wallet size={14} />
                      </span>
                      <p className="font-sans text-xs font-bold uppercase tracking-wider text-emerald-400">
                        Surplus Payment Detected
                      </p>
                      {extraPaymentAmount > 0 && (
                        <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-sans text-[11px] font-bold text-emerald-300 tabular-nums">
                          +{formatNaira(extraPaymentAmount)}
                        </span>
                      )}
                    </div>
                    <p className="font-sans text-xs leading-relaxed text-white/75">
                      We verified{" "}
                      <strong className="text-white">
                        {formatNaira(amountPaid || grandTotal + extraPaymentAmount)}
                      </strong>{" "}
                      for an order total of{" "}
                      <strong className="text-white">
                        {formatNaira(grandTotal)}
                      </strong>
                      . Choose how you would like your surplus of{" "}
                      <strong className="text-emerald-300">
                        {formatNaira(extraPaymentAmount)}
                      </strong>{" "}
                      settled:
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      disabled={isProcessingOverpayment}
                      onClick={() => handleResolveOverpayment("WALLET")}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FFB400] px-4 py-2.5 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 disabled:opacity-50 ${focusRing}`}
                    >
                      {isProcessingOverpayment ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          <span>Processing...</span>
                        </>
                      ) : (
                        <>
                          <Wallet size={14} />
                          <span>Credit  Wallet</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isProcessingOverpayment}
                      onClick={() => handleResolveOverpayment("REFUND")}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 font-sans text-xs font-semibold text-white/85 transition-colors hover:border-white/35 hover:bg-white/10 disabled:opacity-50 ${focusRing}`}
                    >
                      <RotateCcw size={13} />
                      <span>Request Bank Refund</span>
                    </button>
                  </div>
                </div>

                {overpaymentError && (
                  <div
                    role="alert"
                    className="mt-3 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
                  >
                    <AlertCircle size={14} className="mt-0.5 shrink-0 text-red-400" />
                    <span>{overpaymentError}</span>
                  </div>
                )}
              </section>
            )}

            {/* 4. Resolved Overpayment Neutral Sticky Note (BE-ADR-008: quiet neutral gray/white) */}
            {category !== "Overpayment" && (resolutionStatus || overpaymentFeedback) && (
              <section className="rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2 font-sans text-xs text-white/65">
                  <div className="flex items-center gap-2">
                    <Wallet size={14} className="shrink-0 text-white/45" />
                    <span>
                      {overpaymentFeedback ||
                        (resolutionStatus === "WALLET_CREDITED"
                          ? `${extraPaymentAmount > 0 ? `${formatNaira(extraPaymentAmount)} ` : ""}surplus credited to your  Wallet.`
                          : resolutionStatus === "REFUNDED"
                            ? `${extraPaymentAmount > 0 ? `${formatNaira(extraPaymentAmount)} ` : ""}surplus refunded.`
                            : `${extraPaymentAmount > 0 ? `${formatNaira(extraPaymentAmount)} ` : ""}surplus refund request pending review.`)}
                    </span>
                  </div>
                  {resolutionStatus === "WALLET_CREDITED" && (
                    <Link
                      to="/account?tab=wallet"
                      className={`font-sans text-xs font-medium text-white/80 underline underline-offset-4 transition-colors hover:text-[#FFB400] ${focusRing}`}
                    >
                      View  Wallet
                    </Link>
                  )}
                </div>
              </section>
            )}


            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
              {/* LEFT COLUMN (8 COLS): FULFILLMENT, PIECES & CLIENT NOTE */}
              <div className="space-y-6 lg:col-span-8">
                {/* <FulfillmentJourneyCard order={order} category={category} /> */}

                <OrderedPiecesCard items={items} />

                {/* Optional Client Tailoring / Delivery Note */}
                {order.customer_note && String(order.customer_note).trim() && (
                  <section className={`rounded-2xl border p-6 ${theme.card}`}>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#FFB400]">
                      <FileText size={14} />
                      <span>Client Dispatch &amp; Tailoring Note</span>
                    </div>
                    <blockquote className="mt-3 rounded-xl border border-white/10 bg-[#1A1A1A] p-4 font-sans text-xs leading-relaxed text-white/75 italic">
                      &ldquo;{String(order.customer_note).trim()}&rdquo;
                    </blockquote>
                  </section>
                )}
              </div>

             
              <aside className="space-y-6 lg:col-span-4 lg:sticky lg:top-24 lg:self-start">
                {/* 1. Payment Summary Card */}
                <section className={`rounded-2xl border p-6 ${theme.card}`}>
                  <div className="border-b border-white/10 pb-4">

                    <h2 className="mt-1 font-display text-2xl font-semibold text-[#F9FAFB]">
                      Payment Summary
                    </h2>
                  </div>

                  {/* Core Pricing Math */}
                  <dl className="mt-5 space-y-3 font-sans text-xs">
                    <div className="flex items-center justify-between">
                      <dt className={theme.body}>Pieces Subtotal</dt>
                      <dd className="font-medium text-white tabular-nums">
                        {formatNaira(subtotalAmount)}
                      </dd>
                    </div>

                    {totalDiscount > 0 && (
                      <div className="flex items-center justify-between text-emerald-400">
                        <dt>Privilege Discount</dt>
                        <dd className="font-semibold tabular-nums">
                          -{formatNaira(totalDiscount)}
                        </dd>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <dt className={theme.body}>Delivery &amp; Handling</dt>
                      <dd className="font-medium text-white tabular-nums">
                        {shippingFee > 0
                          ? formatNaira(shippingFee)
                          : "Complimentary"}
                      </dd>
                    </div>

                    <div className="flex items-baseline justify-between border-t border-white/10 pt-3.5">
                      <dt className="font-sans text-sm font-semibold text-white">
                        Grand Total
                      </dt>
                      <dd className="font-sans text-xl font-bold text-[#FFB400] tabular-nums">
                        {formatNaira(grandTotal)}
                      </dd>
                    </div>
                  </dl>

                  {/* Recessed Payment Settlement Well */}
                  <div className="mt-5 space-y-2.5 rounded-xl border border-white/10 bg-[#1A1A1A] p-4 font-sans text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className={theme.muted}>Payment Method</span>
                      <span className="text-right font-semibold text-white/90">
                        {formatMethodLabel(
                          order.payment_method_name,
                          "Online Checkout"
                        )}
                      </span>
                    </div>

                    {walletAmountPaid > 0 && (
                      <div className="flex items-center justify-between gap-2">
                        <span className={theme.muted}> Wallet Paid</span>
                        <span className="font-medium text-white tabular-nums">
                          {formatNaira(walletAmountPaid)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <span className={theme.muted}>Verified Paid</span>
                      <span className="font-semibold text-white tabular-nums">
                        {formatNaira(amountPaid)}
                      </span>
                    </div>

                    {remainingBalance > 0 && !isCashOnDelivery && (
                      <div className="flex items-center justify-between gap-2 border-t border-white/5 pt-2 text-amber-300">
                        <span className="font-medium">Remaining Balance</span>
                        <span className="font-bold tabular-nums">
                          {formatNaira(remainingBalance)}
                        </span>
                      </div>
                    )}

                    {extraPaymentAmount > 0 && category === "Overpayment" && (
                      <div className="flex items-center justify-between gap-2 border-t border-white/5 pt-2 text-emerald-300">
                        <span className="font-medium">Surplus Paid</span>
                        <span className="font-bold tabular-nums">
                          +{formatNaira(extraPaymentAmount)}
                        </span>
                      </div>
                    )}

                    {order.payment_reference && (
                      <div className="flex items-center justify-between gap-2 border-t border-white/5 pt-2.5">
                        <span className={theme.muted}>Reference</span>
                        <CopyCodeButton
                          value={order.payment_reference}
                          copyKey="payment_reference"
                          copiedKey={copiedKey}
                          onCopy={handleCopyText}
                          label="payment reference"
                        />
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-2 font-sans text-[11px] text-white/40">
                    <ShieldCheck size={14} className="shrink-0 text-[#FFB400]/75" />
                    <span>
                      Protected by Marvelam verified ledger reconciliation.
                    </span>
                  </div>
                </section>

                {/* 2. Consignment & Shipping Destination Card */}
                <section className={`rounded-2xl border p-6 ${theme.card}`}>
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div>

                      <h2 className="mt-1 font-display text-2xl font-semibold text-[#F9FAFB]">
                        Delivery Address
                      </h2>
                    </div>
                    {address.address_type && (
                      <span className="rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-white/70">
                        {address.address_type}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 space-y-3 font-sans text-xs">
                    <div className="rounded-xl border border-white/10 bg-[#1A1A1A] p-4">
                      <p className="font-semibold text-white">{recipientName}</p>
                      {streetLine ? (
                        <p className="mt-1.5 leading-relaxed text-white/70">
                          {streetLine}
                        </p>
                      ) : (
                        <p className="mt-1.5 text-white/45">
                          Address snapshot not recorded.
                        </p>
                      )}
                      {cityStateCountry && (
                        <p className="mt-0.5 text-white/60">
                          {cityStateCountry}
                        </p>
                      )}
                      {address.additional_info && (
                        <p className="mt-2 border-t border-white/5 pt-2 text-[11px] text-white/50">
                          Landmark / Note: {address.additional_info}
                        </p>
                      )}
                    </div>

                    {(address.phone_number || address.alternative_phone_number) && (
                      <div className="flex items-start gap-2.5 px-1 text-white/65">
                        <Phone
                          size={13}
                          className="mt-0.5 shrink-0 text-[#FFB400]/80"
                        />
                        <div>
                          <p>{address.phone_number}</p>
                          {address.alternative_phone_number && (
                            <p className="text-white/45">
                              Alt: {address.alternative_phone_number}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {order.delivery_method_name && (
                      <div className="flex items-center gap-2.5 px-1 text-white/65">
                        <MapPin
                          size={13}
                          className="shrink-0 text-[#FFB400]/80"
                        />
                        <span>
                          Method:{" "}
                          <strong className="font-medium text-white/90">
                            {formatMethodLabel(order.delivery_method_name)}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>
                </section>

                {/* 3. Bespoke  Concierge Card
                <section className="rounded-2xl border border-[#FFB400]/20 bg-gradient-to-b from-[#1C180E] to-[#151515] p-5 shadow-lg">
                  <div className="flex items-center gap-2 font-display text-lg font-semibold text-[#FFB400]">
                    <Scissors size={16} />
                    <span>Personal  Concierge</span>
                  </div>
                  <p className="mt-2 font-sans text-xs leading-relaxed text-white/65">
                    Questions regarding tailoring specifications, delivery scheduling,
                    or returns for{" "}
                    <span className="font-sans font-semibold text-white/90">
                      #{displayOrderNumber}
                    </span>
                    ?
                  </p>
                  <Link
                    to="/support"
                    className={`mt-4 inline-flex items-center gap-2 rounded-xl bg-[#FFB400] px-4 py-2.5 font-sans text-xs font-bold text-[#0F0F0F] shadow-sm transition-all hover:scale-[1.02] hover:bg-[#FFB400]/90 ${focusRing}`}
                  >
                    <span>Speak with Concierge</span>
                    <ExternalLink size={12} />
                  </Link>
                </section> */}
              </aside>
            </div>

            {/* Printable Official Invoice Modal */}
            <InvoiceModal
              order={order}
              isOpen={showInvoice}
              onClose={() => setShowInvoice(false)}
            />
          </div>
        ) : null}
      </main>
    </div>
  );
}

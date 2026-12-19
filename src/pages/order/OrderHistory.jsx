import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useOutletContext, useSearchParams } from "react-router";
import {
  Package,
  Truck,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  Star,
  Search,
  AlertCircle,
  RefreshCw,
  ShoppingBag,
  RotateCcw,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  Printer,
  X,
  PauseCircle,
  Wallet,
  CreditCard,
  Loader2,
} from "lucide-react";

import { theme, focusRing } from "../../utils/theme";
import formatNaira from "../../utils/formatNaira";

import apiClient, { ENDPOINTS } from "../../utils/client";
import {
  extractPaymentAmounts,
  extractPaymentErrorMessage,
  isOnlineUnpaidOrder,
  reinitializeOrderPayment,
  submitOverpaymentResolution,
} from "../../utils/paymentCallback";



/* ─────────────────────────── Status Tokens ─────────────────────────── */

export const STATUS_FILTERS = [
  "All Orders",
  "Awaiting Payment",
  "Processing",
  "On Hold",
  "Overpayment",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Failed",
  "Returned",
];

export const STATUS_STYLES = {
  "Awaiting Payment": {
    icon: CreditCard,
    className: "border-amber-500/40 bg-amber-500/10 text-amber-400",
    label: "Awaiting Payment",
  },
  Processing: {
    icon: Clock,
    className: "border-[#FFB400]/40 bg-[#FFB400]/10 text-[#FFB400]",
    label: "Processing",
  },
  "On Hold": {
    icon: PauseCircle,
    className: "border-amber-500/40 bg-amber-500/10 text-amber-400",
    label: "On Hold",
  },
  Overpayment: {
    icon: Wallet,
    className: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
    label: "Overpayment",
  },
  Shipped: {
    icon: Truck,
    className: "border-blue-400/40 bg-blue-400/10 text-blue-400",
    label: "Shipped",
  },
  Delivered: {
    icon: CheckCircle2,
    className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-400",
    label: "Delivered",
  },
  Cancelled: {
    icon: XCircle,
    className: "border-neutral-500/40 bg-neutral-500/10 text-neutral-400",
    label: "Cancelled",
  },
  Failed: {
    icon: AlertCircle,
    className: "border-red-500/40 bg-red-500/10 text-red-400",
    label: "Failed",
  },
  Returned: {
    icon: RotateCcw,
    className: "border-purple-400/40 bg-purple-400/10 text-purple-400",
    label: "Returned",
  },
};

/* ─────────────────────────── Categorization & Helpers ─────────────────────────── */

export function getOrderCategory(order) {
  if (!order) return "Processing";

  const orderStatus = String(
    order.order_status || order.status || "",
  )
    .toUpperCase()
    .trim();

  const deliveryStatus = String(order.delivery_status || "")
    .toUpperCase()
    .trim()
    .replace(/_/g, " ");

  const paymentStatus = String(order.payment_status || "")
    .toUpperCase()
    .trim()
    .replace(/_/g, " ");

  const paymentDiscrepancy = String(order.payment_discrepancy || "")
    .toUpperCase()
    .trim();

  // 1. Unclaimed Overpayment Detection (BE-ADR-001 & BE-ADR-008)
  // Resolved overpayments (CREDITED_TO_WALLET / REFUND_REQUESTED / REFUNDED) move to
  // their true fulfillment tab (Processing / Shipped / Delivered) with a neutral sticky note.
  const isResolvedOverpayment =
    paymentDiscrepancy === "CREDITED_TO_WALLET" ||
    paymentDiscrepancy === "REFUND_REQUESTED" ||
    paymentDiscrepancy === "REFUNDED";

  const amountPaid = parseFloat(order.amount_paid) || 0;
  const totalAmount =
    parseFloat(order.total_amount) ||
    parseFloat(order.total_price) ||
    parseFloat(order.grand_total) ||
    0;

  const isUnclaimedOverpaid =
    !isResolvedOverpayment &&
    (paymentDiscrepancy === "OVERPAID" ||
      orderStatus === "OVERPAID" ||
      orderStatus === "OVERPAYMENT" ||
      orderStatus === "OVER_PAYMENT" ||
      paymentStatus === "OVERPAID" ||
      paymentStatus === "OVERPAYMENT" ||
      order.is_overpaid === true ||
      parseFloat(order.overpayment_amount) > 0 ||
      parseFloat(order.extra_payment) > 0 ||
      parseFloat(order.excess_amount) > 0 ||
      (amountPaid > totalAmount && totalAmount > 0));

  if (isUnclaimedOverpaid) {
    return "Overpayment";
  }

  // 2. On Hold Category Detection (strictly reserved for UNDERPAID / explicit hold)
  const isOnHold =
    paymentDiscrepancy === "UNDERPAID" ||
    orderStatus === "ON_HOLD" ||
    orderStatus === "ON HOLD" ||
    orderStatus === "HOLD" ||
    deliveryStatus === "ON_HOLD" ||
    deliveryStatus === "ON HOLD" ||
    deliveryStatus === "HOLD";

  if (isOnHold) {
    return "On Hold";
  }

  // 3. Awaiting Payment (Unpaid online orders — COD orders fall through to Processing)
  if (isOnlineUnpaidOrder(order)) {
    return "Awaiting Payment";
  }

  if (
    orderStatus === "FAILED" ||
    deliveryStatus === "FAILED" ||
    deliveryStatus === "FAILED DELIVERY"
  ) {
    return "Failed";
  }

  if (
    orderStatus === "CANCELED" ||
    orderStatus === "CANCELLED" ||
    deliveryStatus === "CANCELED" ||
    deliveryStatus === "CANCELLED"
  ) {
    return "Cancelled";
  }

  if (orderStatus === "RETURNED" || deliveryStatus === "RETURNED") {
    return "Returned";
  }

  if (
    deliveryStatus === "DELIVERED" ||
    orderStatus === "COMPLETED" ||
    Boolean(order.delivered_day)
  ) {
    return "Delivered";
  }

  if (deliveryStatus === "SHIPPED" || deliveryStatus === "OUT FOR DELIVERY") {
    return "Shipped";
  }

  if (
    (orderStatus === "CONFIRMED" ||
      orderStatus === "CREATED" ||
      orderStatus === "PAID" ||
      !orderStatus) &&
    (deliveryStatus === "PENDING" ||
      deliveryStatus === "WAITING TO BE SHIPPED" ||
      !deliveryStatus)
  ) {
    return "Processing";
  }

  if (order.delivered_day) return "Delivered";
  return "Processing";
}

function formatOrderDate(dateStr) {
  if (!dateStr) return "N/A";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

/* ─────────────────────────── Component: Invoice Modal ─────────────────────────── */

function InvoiceModal({ order, isOpen, onClose }) {
  if (!isOpen || !order) return null;

  const displayOrderNumber =
    order.order_number || (order.id ? String(order.id).slice(0, 8) : "N/A");
  const invoiceNumber = `INV-${displayOrderNumber.replace(/^#/, "")}`;
  const address = order.shipping_address_snapshot || {};
  const items = order.orderitems || order.items || [];

  const subtotal =
    parseFloat(order.sub_total_amount) ||
    items.reduce((sum, i) => {
      const itemPrice =
        parseFloat(i.total_amount) ||
        (parseFloat(i.unit_price) || 0) * (Number(i.quantity) || 1);
      return sum + itemPrice;
    }, 0);

  const shippingFee = parseFloat(order.shipping_fee) || 0;
  const discount = parseFloat(order.total_discount) || 0;
  const grandTotal =
    parseFloat(order.total_amount) ||
    parseFloat(order.total_price) ||
    subtotal + shippingFee - discount;

  const userEmail =
    order.customer_email ||
    order.email ||
    localStorage.getItem("mac_user_email") ||
    "customer@marvelam.com";

  const customerName =
    order.customer_name ||
    (address.first_name || address.last_name
      ? `${address.first_name || ""} ${address.last_name || ""}`.trim()
      : "Marvelam Valued Client");

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className={`relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border p-6 sm:p-8 ${theme.card}`}>
        {/* Modal Controls */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <span className="font-display text-xl text-[#FFB400]">Marvelam</span>
            <span className={`font-sans text-xs ${theme.muted}`}>&bull; Official Invoice</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className={`flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 font-sans text-xs text-white hover:border-[#FFB400] hover:text-[#FFB400] ${focusRing}`}
            >
              <Printer size={13} /> Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`rounded-md p-1.5 text-white/50 hover:bg-white/10 hover:text-white ${focusRing}`}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Invoice Metadata */}
        <div className="mt-6 grid grid-cols-2 gap-4 text-xs">
          <div>
            <p className={theme.muted}>Invoice Number:</p>
            <p className="font-mono font-semibold text-white">{invoiceNumber}</p>
            <p className={`mt-2 ${theme.muted}`}>Order ID:</p>
            <p className="font-mono font-semibold text-white">#{displayOrderNumber}</p>
            <p className={`mt-2 ${theme.muted}`}>Order Date:</p>
            <p className="font-sans text-white">{formatOrderDate(order.ordered_day || order.created_at)}</p>
          </div>
          <div className="text-right">
            <p className={theme.muted}>Billed To:</p>
            <p className="font-sans font-semibold text-white">{customerName}</p>
            <p className={`mt-1 font-sans ${theme.muted}`}>{userEmail}</p>
            {address.address && (
              <p className={`mt-1 font-sans ${theme.muted}`}>
                {address.address}, {address.city || address.state}
              </p>
            )}
          </div>
        </div>

        {/* Itemized Table */}
        <div className="mt-6 overflow-hidden rounded-lg border border-white/10">
          <table className="w-full text-left font-sans text-xs">
            <thead className="border-b border-white/10 bg-white/5">
              <tr>
                <th className="p-3 text-white">Item</th>
                <th className="p-3 text-center text-white">Qty</th>
                <th className="p-3 text-right text-white">Unit Price</th>
                <th className="p-3 text-right text-white">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {items.map((item, idx) => {
                const qty = Number(item.quantity) || 1;
                const unitPrice = parseFloat(item.unit_price) || 0;
                const itemTotal = parseFloat(item.total_amount) || unitPrice * qty;
                return (
                  <tr key={item.id || idx}>
                    <td className="p-3 text-white/90">{item.name || "Custom Apparel"}</td>
                    <td className="p-3 text-center text-white/70">{qty}</td>
                    <td className="p-3 text-right text-white/70">{formatNaira(unitPrice)}</td>
                    <td className="p-3 text-right font-semibold text-[#FFB400]">{formatNaira(itemTotal)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals Summary */}
        <div className="mt-6 flex justify-end">
          <div className="w-64 space-y-2 font-sans text-xs">
            <div className="flex justify-between">
              <span className={theme.muted}>Subtotal:</span>
              <span className="text-white">{formatNaira(subtotal)}</span>
            </div>
            {shippingFee > 0 && (
              <div className="flex justify-between">
                <span className={theme.muted}>Shipping Fee:</span>
                <span className="text-white">{formatNaira(shippingFee)}</span>
              </div>
            )}
            {discount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount:</span>
                <span>-{formatNaira(discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold">
              <span className="text-white">Grand Total:</span>
              <span className="text-[#FFB400]">{formatNaira(grandTotal)}</span>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center font-sans text-[11px] text-white/40">
          Thank you for choosing Marvelam Luxury Apparel & Textiles.
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────── Component: Status Badge ─────────────────────────── */

function StatusBadge({ category }) {
  const config = STATUS_STYLES[category] || STATUS_STYLES.Processing;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-sans text-[11px] font-semibold ${config.className}`}
    >
      <Icon size={12} />
      {config.label}
    </span>
  );
}

/* ─────────────────────────── Component: Order Card ─────────────────────────── */

function resolveOrderOverpaymentStatus(order = {}) {
  if (order.overpayment_resolution) return order.overpayment_resolution;
  const gap = String(order.payment_discrepancy || "").toUpperCase().trim();
  if (gap === "CREDITED_TO_WALLET") return "WALLET_CREDITED";
  if (gap === "REFUND_REQUESTED") return "REFUND_REQUESTED";
  if (gap === "REFUNDED") return "REFUNDED";
  return null;
}

function OrderCard({ order, onOverpaymentResolved }) {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [isProcessingAction, setIsProcessingAction] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);
  const [actionError, setActionError] = useState("");
  const [isStartingPayment, setIsStartingPayment] = useState(false);
  const [paymentActionError, setPaymentActionError] = useState("");

  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted) setIsStartingPayment(false);
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  const items = order.orderitems || order.items || [];
  const category = getOrderCategory(order);
  const resolutionStatus = resolveOrderOverpaymentStatus(order);

  const totalItemCount = items.reduce(
    (sum, i) => sum + (Number(i.quantity) || 1),
    0,
  );

  const totalAmount =
    parseFloat(order.total_amount) ||
    parseFloat(order.total_price) ||
    parseFloat(order.grand_total) ||
    items.reduce((sum, i) => {
      const itemTotal =
        parseFloat(i.total_amount) ||
        parseFloat(i.unit_price) * (Number(i.quantity) || 1) ||
        0;
      return sum + itemTotal;
    }, 0);

  const {
    amountPaid,
    remaining: remainingBalance,
    excess: extraPaymentAmount,
    walletAmountPaid,
  } = extractPaymentAmounts({
    ...order,
    total_amount: totalAmount,
  });
  const isUnderpaidHold =
    String(order.payment_discrepancy || "").toUpperCase().trim() === "UNDERPAID" ||
    (amountPaid > 0 && remainingBalance > 0);

  const handleCompletePayment = async () => {
    if (!order.id || isStartingPayment) return;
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

  const handleAddToWallet = async () => {
    if (isProcessingAction || resolutionStatus) return;
    setActionError("");
    setActionFeedback(null);
    setIsProcessingAction(true);
    try {
      const result = await submitOverpaymentResolution({
        type: "WALLET",
        orderNumber: order.order_number || order.id,
      });
      const credited = result.creditedAmount || extraPaymentAmount;
      setActionFeedback(
        result.alreadyCredited
          ? `Surplus of ${formatNaira(credited)} was already credited to your Atelier Wallet.`
          : `${formatNaira(credited)} credited to your Atelier Wallet. New balance: ${formatNaira(result.walletBalance)}.`
      );
      onOverpaymentResolved?.(order.id || order.order_number, {
        paymentDiscrepancy: result.paymentDiscrepancy || "CREDITED_TO_WALLET",
        creditedAmount: credited,
        walletBalance: result.walletBalance,
        alreadyCredited: result.alreadyCredited,
      });
    } catch (err) {
      setActionError(
        extractPaymentErrorMessage(
          err,
          "Unable to credit your wallet right now. Please try again."
        )
      );
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleRequestRefund = async () => {
    if (isProcessingAction || resolutionStatus) return;
    setActionError("");
    setActionFeedback(null);
    setIsProcessingAction(true);
    try {
      const result = await submitOverpaymentResolution({
        type: "REFUND",
        orderNumber: order.order_number || order.id,
      });
      setActionFeedback(
        `Refund request for ${formatNaira(extraPaymentAmount)} has been submitted.`
      );
      onOverpaymentResolved?.(order.id || order.order_number, {
        paymentDiscrepancy: result.paymentDiscrepancy || "REFUND_REQUESTED",
      });
    } catch (err) {
      setActionError(
        extractPaymentErrorMessage(
          err,
          "Unable to submit your refund request right now. Please try again."
        )
      );
    } finally {
      setIsProcessingAction(false);
    }
  };

  const displayOrderNumber =
    order.order_number || (order.id ? String(order.id).slice(0, 8) : "N/A");

  return (
    <article
      className={`rounded-xl border transition-colors duration-200 hover:border-white/20 ${theme.card}`}
    >
      {/* Top Header Row */}
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {/* Thumbnails preview */}
          <div className="-space-x-3 flex shrink-0">
            {items.slice(0, 3).map((item, idx) => (
              <img
                key={item.id || idx}
                src={
                  item.image ||
                  `https://picsum.photos/seed/${item.id || idx}/80/100`
                }
                alt={item.name || "Order Item"}
                onError={(e) => {
                  e.target.src = "https://picsum.photos/seed/marvelam/80/100";
                }}
                className="h-12 w-10 rounded-md border-2 border-[#151515] bg-neutral-900 object-cover"
              />
            ))}
            {items.length === 0 && (
              <div className="flex h-12 w-10 items-center justify-center rounded-md border-2 border-[#151515] bg-[#222] text-white/40">
                <Package size={16} />
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <p className="font-display text-sm font-bold text-white">
                Order #{displayOrderNumber}
              </p>
              {items.length > 0 && (
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/70">
                  {totalItemCount} {totalItemCount === 1 ? "item" : "items"}
                </span>
              )}
            </div>

            <p className={`mt-0.5 font-sans text-xs ${theme.muted}`}>
              Placed on {formatOrderDate(order.ordered_day || order.created_at)}
              {order.delivered_day && (
                <span> &middot; Delivered on {formatOrderDate(order.delivered_day)}</span>
              )}
            </p>
          </div>
        </div>

        {/* Status Badge & Total Price */}
        <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
          <StatusBadge category={category} />
          <div className="text-right">
            <p className="font-display text-xl font-bold text-[#FFB400]">
              {formatNaira(totalAmount)}
            </p>
            <p className={`font-sans text-[11px] ${theme.faint}`}>Total Price</p>
          </div>
        </div>
      </div>

      {/* Expandable Items Breakdown Table */}
      {items.length > 0 && (
        <div className="border-t border-white/5 bg-[#121212] px-5 py-3">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className={`flex items-center gap-1.5 font-sans text-xs font-medium transition-colors hover:text-[#FFB400] ${theme.body} ${focusRing}`}
          >
            <span>{expanded ? "Hide" : "View"} Item Breakdown ({items.length})</span>
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {expanded && (
            <div className="mt-3 space-y-3 pt-2">
              {items.map((item, idx) => {
                const qty = Number(item.quantity) || 1;
                const uPrice = parseFloat(item.unit_price) || 0;
                const itemTotal = parseFloat(item.total_amount) || uPrice * qty;

                return (
                  <div
                    key={item.id || idx}
                    className="flex flex-col gap-3 rounded-lg border border-white/5 bg-[#181818] p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          item.image ||
                          `https://picsum.photos/seed/${item.id || idx}/80/100`
                        }
                        alt={item.name || "Item"}
                        onError={(e) => {
                          e.target.src = "https://picsum.photos/seed/marvelam/80/100";
                        }}
                        className="h-12 w-10 shrink-0 rounded-md border border-white/10 object-cover"
                      />
                      <div>
                        <p className="font-sans text-xs font-semibold text-white/90">
                          {item.name || "Custom Item"}
                        </p>
                        <p className={`font-sans text-[11px] ${theme.muted}`}>
                          Qty: {qty} &times; {formatNaira(uPrice)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      {item.item_create_review_url && (
                        <a
                          href={item.item_create_review_url}
                          className="flex items-center gap-0.5 font-sans text-[11px] text-white/60 hover:text-[#FFB400]"
                        >
                          <Star size={11} /> Review
                        </a>
                      )}
                      <p className="font-sans text-xs font-bold text-[#FFB400]">
                        {formatNaira(itemTotal)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─── Awaiting Payment Recovery Section ─── */}
      {category === "Awaiting Payment" && (
        <div className="border-t border-amber-500/20 bg-amber-500/10 px-5 py-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-amber-300">
              <CreditCard size={16} className="shrink-0" />
              <p className="font-sans text-xs leading-relaxed">
                <span className="font-bold">Awaiting Payment:</span>{" "}
                {walletAmountPaid > 0 && remainingBalance > 0 ? (
                  <>
                    Paid{" "}
                    <span className="font-semibold text-white">
                      {formatNaira(walletAmountPaid)}
                    </span>{" "}
                    from Wallet &bull; Remaining Balance:{" "}
                    <span className="font-bold text-amber-200">
                      {formatNaira(remainingBalance)}
                    </span>
                    . Complete payment to start fulfillment.
                  </>
                ) : (
                  "Your order has been saved and is waiting for payment confirmation before fulfillment begins."
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {order.payment_reference && (
                <Link
                  to={`/payment/callback?reference=${encodeURIComponent(order.payment_reference)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 font-sans text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/20"
                >
                  <RefreshCw size={12} />
                  <span>Already Paid? Check Status</span>
                </Link>
              )}
              <button
                type="button"
                disabled={isStartingPayment}
                onClick={handleCompletePayment}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#FFB400] px-4 py-2 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 disabled:opacity-60 cursor-pointer"
              >
                {isStartingPayment ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Redirecting...</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={13} />
                    <span>Complete Payment</span>
                  </>
                )}
              </button>
            </div>
          </div>
          {paymentActionError && (
            <p role="alert" className="mt-2 font-sans text-xs text-red-300">
              {paymentActionError}
            </p>
          )}
        </div>
      )}

      {/* ─── On Hold Notice Section ─── */}
      {category === "On Hold" && (
        <div className="border-t border-amber-500/20 bg-amber-500/10 px-5 py-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-amber-300">
              <PauseCircle size={16} className="shrink-0" />
              {isUnderpaidHold ? (
                <p className="font-sans text-xs leading-relaxed">
                  <span className="font-bold">Order On Hold (Balance Due):</span>{" "}
                  Paid{" "}
                  <span className="font-semibold text-white">
                    {formatNaira(amountPaid)}
                  </span>{" "}
                  &bull; Remaining Balance:{" "}
                  <span className="font-bold text-amber-200">
                    {formatNaira(remainingBalance)}
                  </span>
                  . Settle the remaining balance to release fulfillment.
                </p>
              ) : (
                <p className="font-sans text-xs leading-relaxed">
                  <span className="font-bold">Order On Hold:</span> This order is
                  awaiting client measurement verification or fabric allocation
                  before proceeding to our master atelier.
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isUnderpaidHold && (
                <button
                  type="button"
                  disabled={isStartingPayment}
                  onClick={handleCompletePayment}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFB400] px-3.5 py-2 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 disabled:opacity-60 cursor-pointer"
                >
                  {isStartingPayment ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Redirecting...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard size={13} />
                      <span>Complete Remaining Balance</span>
                    </>
                  )}
                </button>
              )}
              <a
                href="https://wa.me/2348000000000"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 font-sans text-xs font-semibold text-amber-300 hover:bg-amber-400/20"
              >
                <span>Contact Concierge</span>
              </a>
            </div>
          </div>
          {paymentActionError && (
            <p role="alert" className="mt-2 font-sans text-xs text-red-300">
              {paymentActionError}
            </p>
          )}
        </div>
      )}

      {/* ─── Unclaimed Overpayment Resolution Section ─── */}
      {category === "Overpayment" && (
        <div className="border-t border-emerald-500/20 bg-gradient-to-r from-emerald-950/30 via-[#151515] to-[#151515] px-5 py-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <Wallet size={14} />
                </span>
                <p className="font-sans text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Excess Payment Detected
                </p>
                {extraPaymentAmount > 0 && (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    +{formatNaira(extraPaymentAmount)}
                  </span>
                )}
              </div>
              <p className="font-sans text-xs text-white/70">
                You paid{" "}
                <span className="font-semibold text-white">
                  {formatNaira(amountPaid || totalAmount + extraPaymentAmount)}
                </span>{" "}
                for this order worth{" "}
                <span className="font-semibold text-white">
                  {formatNaira(totalAmount)}
                </span>
                . Select how you would like your surplus of{" "}
                <span className="font-bold text-emerald-400">
                  {formatNaira(extraPaymentAmount)}
                </span>{" "}
                handled:
              </p>
            </div>

            {/* Overpayment Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1 md:pt-0">
              <button
                type="button"
                disabled={isProcessingAction}
                onClick={handleAddToWallet}
                className="flex items-center gap-1.5 rounded-lg bg-[#FFB400] px-3.5 py-2 font-sans text-xs font-bold text-[#0F0F0F] shadow-sm transition-all hover:bg-[#FFB400]/90 hover:scale-[1.02] disabled:opacity-50 cursor-pointer"
              >
                {isProcessingAction ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Crediting...</span>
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
                disabled={isProcessingAction}
                onClick={handleRequestRefund}
                className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3.5 py-2 font-sans text-xs font-semibold text-white/80 transition-all hover:border-white/35 hover:bg-white/10 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Request Refund</span>
              </button>
            </div>
          </div>

          {actionError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0 text-red-400" />
              <span>{actionError}</span>
            </div>
          )}

          {actionFeedback && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white/80">
              <CheckCircle2 size={14} className="shrink-0 text-white/70" />
              <span>{actionFeedback}</span>
            </div>
          )}
        </div>
      )}

      {/* ─── Resolved Overpayment Neutral Sticky Note (BE-ADR-008: faint gray/white, no green) ─── */}
      {category !== "Overpayment" && resolutionStatus && (
        <div className="border-t border-white/10 bg-white/[0.03] px-5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/60">
            <div className="flex items-center gap-2">
              <Wallet size={13} className="shrink-0 text-white/45" />
              <span>
                {resolutionStatus === "WALLET_CREDITED"
                  ? `${extraPaymentAmount > 0 ? `${formatNaira(extraPaymentAmount)} ` : ""}surplus credited to wallet`
                  : resolutionStatus === "REFUNDED"
                    ? `${extraPaymentAmount > 0 ? `${formatNaira(extraPaymentAmount)} ` : ""}surplus refunded`
                    : `${extraPaymentAmount > 0 ? `${formatNaira(extraPaymentAmount)} ` : ""}surplus refund pending`}
              </span>
            </div>
            {resolutionStatus === "WALLET_CREDITED" && (
              <Link
                to="/account?tab=wallet"
                className="font-sans text-[11px] font-medium text-white/75 underline underline-offset-4 transition-colors hover:text-[#FFB400]"
              >
                View Wallet
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Bottom Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3">
        <Link
          to={`/orders/${order.order_number || order.id}`}
          className="flex items-center gap-1 font-sans text-xs font-semibold text-[#FFB400] hover:underline"
        >
          View Full Details <ChevronRight size={13} />
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {/* Functional Track Order button linking to /track */}
          {category !== "Awaiting Payment" && (
            <Link
              to="/track"
              state={{
                trackingId: order.tracking_id || order.order_number,
                orderNumber: order.order_number,
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#FFB400] bg-[#FFB400]/10 px-3.5 py-1.5 font-sans text-xs font-semibold text-[#FFB400] transition-colors duration-200 hover:bg-[#FFB400] hover:text-[#0F0F0F]"
            >
              <Truck size={13} /> Track Order
            </Link>
          )}

          {category !== "Cancelled" &&
            category !== "Failed" &&
            category !== "Awaiting Payment" && (
            <button
              type="button"
              onClick={() => setShowInvoice(true)}
              className={`flex cursor-pointer items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 font-sans text-xs text-white/75 transition-colors duration-200 hover:border-[#FFB400] hover:text-[#FFB400] ${focusRing}`}
            >
              <Download size={12} /> Invoice
            </button>
          )}

          {category !== "Cancelled" && category !== "Failed" && (
            <Link
              to="/ready-made"
              className="rounded-md bg-[#FFB400] px-3.5 py-1.5 font-sans text-xs font-semibold text-[#0F0F0F] transition-transform duration-200 hover:scale-105"
            >
              Reorder
            </Link>
          )}
        </div>
      </div>

      {/* Interactive Printable Invoice Modal */}
      <InvoiceModal
        order={order}
        isOpen={showInvoice}
        onClose={() => setShowInvoice(false)}
      />
    </article>
  );
}

/* ─────────────────────────── Component: Orders List Panel ─────────────────────────── */
function OrdersPanel({ onSyncOrderTotal, onSyncWalletBalance, showToast }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Synchronize current page with URL query parameters (?page=X)
  const currentPage = Math.max(1, parseInt(searchParams.get("page") || "1", 10));

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [fetchNonce, setFetchNonce] = useState(0);
  const [activeFilter, setActiveFilter] = useState("All Orders");
  const [query, setQuery] = useState("");

  const handleOverpaymentResolved = (orderKey, resolution = {}) => {
    const nextDiscrepancy = resolution.paymentDiscrepancy || "CREDITED_TO_WALLET";
    setOrders((prev) =>
      prev.map((o) =>
        (o.id || o.order_number) === orderKey
          ? { ...o, payment_discrepancy: nextDiscrepancy }
          : o
      )
    );
    if (typeof resolution.walletBalance === "number" && Number.isFinite(resolution.walletBalance)) {
      onSyncWalletBalance?.(resolution.walletBalance);
    }
    if (nextDiscrepancy === "CREDITED_TO_WALLET") {
      const msg = resolution.alreadyCredited
        ? "Surplus was already credited to your Atelier Wallet."
        : `${formatNaira(resolution.creditedAmount || 0)} credited to your Atelier Wallet.`;
      showToast?.(msg, "success");
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage !== currentPage) {
      setLoading(true);
      setError(null);
    }
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (newPage <= 1) {
        next.delete("page");
      } else {
        next.set("page", String(newPage));
      }
      return next;
    });
  };

  const handleFilterChange = (status) => {
    setActiveFilter(status);
    handlePageChange(1);
  };

  const handleRetryLoad = () => {
    setLoading(true);
    setError(null);
    setFetchNonce((n) => n + 1);
  };

  useEffect(() => {
    let ignore = false;
    const token =
      localStorage.getItem("mac_auth_token") ||
      sessionStorage.getItem("mac_auth_token");

    if (!token) {
      Promise.resolve().then(() => {
        if (ignore) return;
        setLoading(false);
        setError("Please sign in to view your orders.");
      });
      return () => {
        ignore = true;
      };
    }

    apiClient
      .get(ENDPOINTS.ORDERS, { params: { page: currentPage } })
      .then((response) => {
        if (ignore) return;
        if (response.data && Array.isArray(response.data.results)) {
          const nextTotal =
            response.data.count ??
            response.data.total_count ??
            response.data.results.length;
          const nextPageSize = Number(response.data.page_size);
          if (nextPageSize > 0) setPageSize(nextPageSize);
          setOrders(response.data.results);
          setTotalCount(nextTotal);
          onSyncOrderTotal?.(nextTotal);
        } else if (Array.isArray(response.data)) {
          setOrders(response.data);
          setTotalCount(response.data.length);
          onSyncOrderTotal?.(response.data.length);
        } else {
          setOrders([]);
          setTotalCount(0);
          onSyncOrderTotal?.(0);
        }
        setError(null);
      })
      .catch((err) => {
        if (ignore) return;
        console.error("Failed to load orders:", err);
        const statusCode = err.response?.status;
        const isAuthError =
          statusCode === 401 ||
          statusCode === 403 ||
          (statusCode === 400 &&
            String(err.response?.data?.message || "")
              .toLowerCase()
              .includes("token"));

        if (isAuthError) {
          setError(
            "Your session has expired or you are not signed in. Please sign in to view your orders."
          );
        } else {
          const rawData = err.response?.data;
          let errorDetail = null;

          if (rawData && typeof rawData === "object") {
            errorDetail = rawData.detail || rawData.message;
          } else if (typeof rawData === "string") {
            if (
              rawData.includes("<html") ||
              rawData.includes("<!doctype") ||
              rawData.includes("<h1")
            ) {
              errorDetail = `Request failed with status code ${statusCode || 500}`;
            } else {
              errorDetail = rawData;
            }
          }

          if (statusCode === 500) {
            errorDetail = "Request failed with status code 500";
          }

          setError(errorDetail || "Unable to retrieve orders. Please try again.");
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [currentPage, fetchNonce, onSyncOrderTotal]);



  const categoryCounts = useMemo(() => {
    const counts = {
      "All Orders": orders.length,
      "Awaiting Payment": 0,
      Processing: 0,
      "On Hold": 0,
      Overpayment: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
      Failed: 0,
      Returned: 0,
    };

    orders.forEach((o) => {
      const cat = getOrderCategory(o);
      if (counts[cat] !== undefined) {
        counts[cat]++;
      }
    });

    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const orderNumber = String(
        order.order_number ,
      ).toLowerCase();
      const items = order.orderitems || order.items || [];
      const category = getOrderCategory(order);

      const matchesCategory =
        activeFilter === "All Orders" || category === activeFilter;

      const matchesQuery =
        query.trim() === "" ||
        orderNumber.includes(query.toLowerCase()) ||
        items.some((i) =>
          String(i.name || "").toLowerCase().includes(query.toLowerCase()),
        );

      return matchesCategory && matchesQuery;
    });
  }, [orders, activeFilter, query]);

  const totalPages = Math.ceil(totalCount / pageSize) || 1;
 

  return (
    <section className="min-w-0 flex-1">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-3xl text-[#F9FAFB]">Order History</h2>
          <p className={`mt-1 font-sans text-sm ${theme.muted}`}>
            Track past orders, view invoices, and manage purchases ({totalCount}{" "}
            recorded)
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by order or item..."
            className={`w-full rounded-full border py-2.5 pl-4 pr-10 font-sans text-sm focus:border-[#FFB400] focus:outline-none ${theme.field}`}
          />
          <Search
            size={15}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mt-5 flex flex-wrap gap-2 border-b border-white/10 pb-4">
        {STATUS_FILTERS.map((status) => {
          const count = categoryCounts[status] ?? 0;
          const isActive = activeFilter === status;

          return (
            <button
              key={status}
              type="button"
              onClick={() => handleFilterChange(status)}
              aria-pressed={isActive}
              className={`flex items-center gap-1.5 rounded-full border px-4 py-1.5 font-sans text-xs font-semibold transition-colors duration-150 ${isActive
                ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F]"
                : "border-white/15 text-white/65 hover:border-white/30"
                }`}
            >
              <span>{status}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${isActive
                  ? "bg-[#0F0F0F]/20 text-[#0F0F0F]"
                  : "bg-white/10 text-white/60"
                  }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Content States */}
      {loading ? (
        <div className="mt-10 py-16 text-center">
          <RefreshCw size={30} className="mx-auto animate-spin text-[#FFB400]" />
          <p className={`mt-3 font-sans text-sm ${theme.body}`}>
            Fetching orders from backend...
          </p>
        </div>
      ) : error ? (
        <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-8 text-center">
          <AlertCircle size={32} className="mx-auto text-red-400" />
          <p className="mt-2 font-sans text-sm text-red-300">{error}</p>
          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleRetryLoad}
              className="rounded-md bg-red-500/20 px-4 py-2 font-sans text-xs font-semibold text-red-200 hover:bg-red-500/30"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => navigate("/login", { state: { from: "/account/orders" } })}
              className="rounded-md bg-[#FFB400] px-4 py-2 font-sans text-xs font-semibold text-[#0F0F0F] transition-colors hover:bg-[#e09e00]"
            >
              Sign In
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filteredOrders.length > 0 ? (
            filteredOrders.map((order) => (
              <OrderCard
                key={order.id || order.order_number}
                order={order}
                onOverpaymentResolved={handleOverpaymentResolved}
              />
            ))
          ) : (
            <div className={`rounded-xl border p-12 text-center ${theme.card}`}>
              <ShoppingBag size={38} className="mx-auto text-white/25" />
              <p className="mt-3 font-display text-xl text-white">
                No {activeFilter !== "All Orders" ? activeFilter.toLowerCase() : ""} orders found
              </p>
              <p className={`mx-auto mt-1 max-w-sm font-sans text-sm ${theme.muted}`}>
                {query || activeFilter !== "All Orders"
                  ? `There are currently no orders under the "${activeFilter}" filter.`
                  : "You have not placed any orders yet. Discover our exclusive bespoke clothing and fabrics."}
              </p>
              <div className="mt-6 flex justify-center gap-3">
                {activeFilter !== "All Orders" && (
                  <button
                    type="button"
                    onClick={() => handleFilterChange("All Orders")}
                    className="rounded-lg border border-white/20 px-4 py-2 font-sans text-xs font-semibold text-white hover:border-[#FFB400]"
                  >
                    View All Orders
                  </button>
                )}
                <Link
                  to="/ready-made"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#FFB400] px-5 py-2.5 font-sans text-sm font-semibold text-[#0F0F0F] hover:bg-[#e09e00]"
                >
                  Explore Catalog
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="mt-8 flex items-center justify-center gap-2 font-sans text-sm"
        >
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-white/15 text-white/70 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronLeft size={15} />
          </button>
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i + 1}
              type="button"
              onClick={() => handlePageChange(i + 1)}
              className={`flex h-9 w-9 items-center justify-center rounded-md border font-semibold ${currentPage === i + 1
                ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F]"
                : "border-white/15 text-white/70 hover:border-[#FFB400] hover:text-[#FFB400]"
                }`}
            >
              {i + 1}
            </button>
          ))}
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
            aria-label="Next page"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-white/15 text-white/70 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronRight size={15} />
          </button>
        </nav>
      )}
    </section>
  );
}

/* ─────────────────────────── Main Page Component ─────────────────────────── */

export default function OrderHistory() {
  const outletContext = useOutletContext() || {};
  return (
    <OrdersPanel
      onSyncOrderTotal={outletContext.handleSyncOrderTotal}
      onSyncWalletBalance={outletContext.handleSyncWalletBalance}
      showToast={outletContext.showToast}
    />
  );
}

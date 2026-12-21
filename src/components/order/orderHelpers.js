import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  Package,
  PauseCircle,
  RotateCcw,
  Truck,
  Wallet,
  XCircle,
} from "lucide-react";

import { isOnlineUnpaidOrder } from "../../utils/paymentCallback";
import { resolveSpaRoute } from "../../utils/routeMapper";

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


export function getOrderCategory(order) {
  if (!order) return "Processing";

  const orderStatus = String(order.order_status || order.status || "")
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

  // 2. On Hold Detection (strictly reserved for UNDERPAID or explicit hold)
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

  // 3. Unpaid online orders (Cash on Delivery orders fall through to Processing)
  if (isOnlineUnpaidOrder(order)) {
    return "Awaiting Payment";
  }

  // 4. Terminal & fulfillment states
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

// What this does: Checks if a surplus payment has already been settled by the client.
// In simple English: Reads the ledger note to see if extra change was already put into
// the client's Atelier Wallet or queued for a bank refund.
export function resolveOrderOverpaymentStatus(order = {}) {
  if (order.overpayment_resolution) return order.overpayment_resolution;
  const gap = String(order.payment_discrepancy || "").toUpperCase().trim();
  if (gap === "CREDITED_TO_WALLET") return "WALLET_CREDITED";
  if (gap === "REFUND_REQUESTED") return "REFUND_REQUESTED";
  if (gap === "REFUNDED") return "REFUNDED";
  return null;
}


export function formatOrderDate(dateStr) {
  if (!dateStr) return "N/A";
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

const METHOD_DISPLAY_LABELS = Object.freeze({
  PAYSTACK: "Paystack Secure Checkout",
  WALLET: "Marvelam Atelier Wallet",
  CASH_ON_DELIVERY: "Cash on Delivery",
  POD: "Pay on Delivery",
  STANDARD_DELIVERY: "Standard Courier Delivery",
  EXPRESS_DELIVERY: "Express Priority Delivery",
  PREMIUM_DELIVERY: "White-Glove VIP Delivery",
});

export function formatMethodLabel(rawCode, fallback = "Not Specified") {
  if (!rawCode) return fallback;
  const normalized = String(rawCode).trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (METHOD_DISPLAY_LABELS[normalized]) {
    return METHOD_DISPLAY_LABELS[normalized];
  }
  return normalized
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function resolveCatalogItemPath(item = {}) {
  const mapped = resolveSpaRoute(item.item_details_url, "");
  if (
    mapped &&
    (mapped.startsWith("/ready-made/") || mapped.startsWith("/fabrics/"))
  ) {
    return mapped.replace(/\/+$/, "");
  }
  return null;
}


export function resolveOrderJourney(order = {}, category = "Processing") {
  const deliveryRaw = String(order.delivery_status || "")
    .toUpperCase()
    .trim()
    .replace(/\s+/g, "_");

  const isTerminalNegative =
    category === "Cancelled" || category === "Failed";
  const isReturned = category === "Returned";

  let activeIndex = 1;
  if (category === "Awaiting Payment" || category === "On Hold") {
    activeIndex = 0;
  } else if (category === "Processing" || category === "Overpayment") {
    activeIndex = 1;
  } else if (category === "Shipped") {
    activeIndex = 2;
  } else if (category === "Delivered" || isReturned) {
    activeIndex = 3;
  }

  const steps = [
    {
      key: "PLACED",
      label: "Order Placed",
      caption: order.ordered_day
        ? formatOrderDate(order.ordered_day)
        : "Recorded",
      icon: Package,
    },
    {
      key: "ATELIER",
      label:
        category === "Awaiting Payment"
          ? "Payment Verification"
          : category === "On Hold"
            ? "On Hold Review"
            : "Atelier Preparation",
      caption:
        deliveryRaw === "WAITING_TO_BE_SHIPPED"
          ? "Packed for courier"
          : category === "Awaiting Payment"
            ? "Awaiting settlement"
            : category === "On Hold"
              ? "Action required"
              : "Quality & tailoring check",
      icon: Clock,
    },
    {
      key: "DISPATCHED",
      label:
        deliveryRaw === "OUT_FOR_DELIVERY"
          ? "Out for Delivery"
          : "Courier Dispatch",
      caption:
        deliveryRaw === "OUT_FOR_DELIVERY"
          ? "Rider en route"
          : category === "Shipped" || category === "Delivered" || isReturned
            ? "Handed to logistics"
            : "Pending dispatch",
      icon: Truck,
    },
    {
      key: "DELIVERED",
      label: isReturned ? "Returned" : "Delivered",
      caption: isReturned
        ? "Return processed"
        : order.delivered_day
          ? formatOrderDate(order.delivered_day)
          : "Destination arrival",
      icon: isReturned ? RotateCcw : CheckCircle2,
    },
  ];

  return steps.map((step, index) => {
    if (isTerminalNegative) {
      return {
        ...step,
        isCompleted: index === 0,
        isCurrent: false,
        isTerminated: index === 1,
      };
    }

    const isCompleted =
      category === "Delivered" || isReturned
        ? true
        : index < activeIndex;
    const isCurrent =
      category === "Delivered" || isReturned
        ? index === 3
        : index === activeIndex;

    return {
      ...step,
      isCompleted,
      isCurrent,
      isTerminated: false,
    };
  });
}



// SECTION 4: UNDERPAYMENT EMAIL REDIRECT QUERY PARAM RESOLVERS (O(1))

// What this does: Maps ?status= and ?error= query params emitted by Django's
// ResolveUnderpaymentRedirectView into deterministic, immutable UI notice descriptors.
// In simple English: Acts like a reception mail-sorter reading a stamped redirect tag
// from an email payment link and picking the exact banner message to show the client.

export const ORDER_DETAILS_REDIRECT_NOTICES = Object.freeze({
  already_paid: Object.freeze({
    id: "already_paid",
    paramKey: "status",
    tone: "success",
    title: "Order Balance Settled",
    message: "This order's balance has already been paid in full.",
  }),
  gateway_unavailable: Object.freeze({
    id: "gateway_unavailable",
    paramKey: "error",
    tone: "warning",
    title: "Payment Gateway Unavailable",
    message:
      "Payment gateway is temporarily unavailable. Please try again shortly.",
  }),
});

export const ORDER_HISTORY_REDIRECT_NOTICES = Object.freeze({
  invalid_or_expired_link: Object.freeze({
    id: "invalid_or_expired_link",
    paramKey: "error",
    tone: "error",
    title: "Invalid or Expired Payment Link",
    message:
      "That payment link is invalid or has expired. Select your order below to check its status.",
  }),
  payment_not_found: Object.freeze({
    id: "payment_not_found",
    paramKey: "error",
    tone: "error",
    title: "Payment Link Not Found",
    message:
      "We couldn't locate that payment link. Please select your order below.",
  }),
});

export function resolveOrderDetailsRedirectNotice(searchParams) {
  if (!searchParams) return null;

  const statusKey = String(searchParams.get("status") || "")
    .trim()
    .toLowerCase();
  if (statusKey === "already_paid") {
    return ORDER_DETAILS_REDIRECT_NOTICES.already_paid;
  }

  const errorKey = String(searchParams.get("error") || "")
    .trim()
    .toLowerCase();
  if (errorKey === "gateway_unavailable") {
    return ORDER_DETAILS_REDIRECT_NOTICES.gateway_unavailable;
  }

  return null;
}

export function resolveOrderHistoryRedirectNotice(searchParams) {
  if (!searchParams) return null;

  const errorKey = String(searchParams.get("error") || "")
    .trim()
    .toLowerCase();
  if (
    errorKey === "invalid_or_expired_link" ||
    errorKey === "payment_not_found"
  ) {
    return ORDER_HISTORY_REDIRECT_NOTICES[errorKey];
  }

  return null;
}

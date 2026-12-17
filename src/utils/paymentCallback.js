
// FILE: src/utils/paymentCallback.js
// MODULE: Paystack Payment Callback State Machine & Recovery Utilities
// ARCHITECTURE: Shared O(1) view resolver, financial ledger extractor, and
//               single-click re-initialization helpers (BE-ADR-001 & BE-ADR-007)


import apiClient, { ENDPOINTS } from "./client";


// SECTION 1: CALLBACK VIEW RESOLVER (O(1) TIME / O(1) SPACE)

// What this does: Turns the backend verify API result (or error) into exactly ONE screen name.
// In simple English: Like a hospital triage desk reading one lab slip and pointing you to the exact room.

export const PENDING_PAYMENT_STATES = Object.freeze([
  "pending",
  "ongoing",
  "processing",
  "queued",
  "initialized",
]);

export function resolveCallbackView({ reference, data, error, isAuthValid = true }) {
  // No reference in URL -> nothing to look up
  if (!reference) return "NOT_FOUND";

  if (error) {
    const code = error.response?.status;
    // Catch both explicit 401s and expired refresh tokens where client.js already logged out
    if (code === 401 || !isAuthValid) return "AUTH_REQUIRED";
    if (code === 404) return "NOT_FOUND";
    return "VERIFY_ERROR";
  }

  const status = String(data?.status || "").toLowerCase().trim();
  const gap = String(data?.payment_discrepancy || "").toUpperCase().trim();

  if (status === "success" || status === "successful") {
    if (gap === "UNDERPAID") return "UNDERPAID"; // Settled, but order balance is still short -> ON_HOLD
    if (gap === "OVERPAID") return "OVERPAID";   // Settled + surplus -> CONFIRMED (fulfillment released)
    return "SUCCESS";                            // Exact / CLEARED -> standard confirmation
  }

  if (PENDING_PAYMENT_STATES.includes(status)) return "PENDING";
  if (status === "abandoned") return "CANCELLED";
  if (status === "reversed") return "REVERSED";
  if (status === "failed") return "FAILED";

  // Unknown gateway state -> never claim "failed" without proof
  return "VERIFY_ERROR";
}


// SECTION 2: FINANCIAL LEDGER EXTRACTOR

// What this does: Normalizes order total, amount paid, remaining balance, and excess amounts.
// In simple English: Like reading a receipt and cleanly calculating what's paid, what's left, or what's extra.

export function extractPaymentAmounts(data = {}) {
  const totalAmount = Math.max(
    0,
    parseFloat(data?.total_amount ?? data?.total_price ?? data?.grand_total) || 0
  );
  const amountPaid = Math.max(0, parseFloat(data?.amount_paid) || 0);

  const explicitRemaining = parseFloat(data?.balance_due ?? data?.remaining_balance);
  const computedRemaining = Math.max(0, totalAmount - amountPaid);
  const remaining =
    Number.isFinite(explicitRemaining) && explicitRemaining > 0
      ? explicitRemaining
      : computedRemaining;

  const explicitExcess = parseFloat(
    data?.excess_amount ?? data?.overpayment_amount ?? data?.extra_payment
  );
  const computedExcess = Math.max(0, amountPaid - totalAmount);
  const excess =
    Number.isFinite(explicitExcess) && explicitExcess > 0
      ? explicitExcess
      : computedExcess;

  const walletAmountPaid = Math.max(0, parseFloat(data?.wallet_amount_paid) || 0);

  return {
    totalAmount,
    amountPaid,
    remaining,
    excess,
    walletAmountPaid,
    hasPriorPartialPayment: amountPaid > 0 && remaining > 0,
  };
}


// SECTION 3: UNPAID ONLINE ORDER PREDICATE (MODE B & ORDER HISTORY)

// What this does: Determines whether an order is an unpaid online order eligible for payment completion.
// In simple English: Checks if an order is waiting at the register (not Cash-on-Delivery and not already paid).

export function isCashOnDeliveryMethod(option) {
  const key = String(
    option?.code || option?.display_code || option?.label || ""
  ).toLowerCase();
  return key.includes("cash") || key.includes("pod") || key.includes("delivery");
}

export function isOnlineGatewayMethod(option) {
  const key = String(
    option?.code || option?.display_code || option?.label || ""
  ).toLowerCase();
  return (
    option?.is_card === true ||
    key.includes("paystack") ||
    key.includes("stripe") ||
    key.includes("flutterwave") ||
    key.includes("card")
  );
}

export function isOnlineUnpaidOrder(
  order,
  { maxAgeHours = null, allowStatuses = ["CREATED", "PENDING"] } = {}
) {
  if (!order || typeof order !== "object") return false;
  if (order.can_retry_payment === false) return false;

  const orderStatus = String(order.order_status || order.status || "")
    .toUpperCase()
    .trim();
  const paymentStatus = String(order.payment_status || "")
    .toUpperCase()
    .trim();
  const method = String(order.payment_method_name || "")
    .toUpperCase()
    .trim();

  // OrderHistory uses default [CREATED, PENDING]; Checkout Mode B passes [CREATED, PENDING, ON_HOLD, FAILED]
  if (!allowStatuses.includes(orderStatus)) return false;
  if (!method || method.includes("CASH") || method.includes("COD")) return false;
  if (["SUCCESSFUL", "PAID"].includes(paymentStatus)) return false;

  if (maxAgeHours !== null) {
    const rawCreated = order.created_at || order.ordered_at;
    if (!rawCreated) return false;
    const createdMs = new Date(rawCreated).getTime();
    if (Number.isNaN(createdMs)) return false;
    const ageMs = Date.now() - createdMs;
    if (ageMs < 0 || ageMs >= maxAgeHours * 3600 * 1000) return false;
  }

  return true;
}


// SECTION 4: ERROR MESSAGE NORMALIZER & PAYMENT RE-INITIALIZATION

// What this does: Extracts readable server errors and launches single-click payment re-initialization.
// In simple English: Like asking the cashier for a fresh payment link for an existing saved invoice.

export function extractPaymentErrorMessage(err, fallback = "Unable to contact payment service.") {
  if (err?.code === "ECONNABORTED" || err?.code === "ERR_CANCELED" || err?.name === "CanceledError") {
    return "The request timed out before the server responded. Please try again.";
  }

  const statusCode = err?.response?.status;
  const contentType = String(err?.response?.headers?.["content-type"] || "").toLowerCase();
  const data = err?.response?.data;

  // Never render raw 5xx payloads, HTML error pages, or Django plain-text DEBUG tracebacks in UI
  if (statusCode >= 500) {
    if (data && typeof data === "object" && !Array.isArray(data)) {
      const safeJsonDetail = data.detail || data.message || data.error;
      if (typeof safeJsonDetail === "string" && safeJsonDetail.length <= 240) {
        return safeJsonDetail;
      }
    }
    return fallback;
  }

  if (!data) {
    return err?.message && !err?.response
      ? "Network error while contacting the server. Please check your connection and try again."
      : err?.message || fallback;
  }

  if (typeof data === "string") {
    const trimmed = data.trim();
    const isRawServerDump =
      !trimmed ||
      trimmed.length > 260 ||
      contentType.includes("text/html") ||
      trimmed.includes("<html") ||
      trimmed.includes("<!doctype") ||
      trimmed.includes("<h1") ||
      trimmed.includes("Traceback (most recent call last)") ||
      trimmed.includes("OperationalError at ");
    return isRawServerDump ? fallback : trimmed;
  }

  const unwrap = (val) => (Array.isArray(val) ? val[0] : val);
  const msg =
    unwrap(data.detail) ||
    unwrap(data.message) ||
    unwrap(data.error) ||
    unwrap(data.non_field_errors);
  if (msg) return String(msg);

  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    return Array.isArray(val) ? `${firstKey}: ${val[0]}` : `${firstKey}: ${val}`;
  }

  return fallback;
}

export async function reinitializeOrderPayment({ orderId, methodCode = "PAYSTACK" }) {
  if (!orderId) {
    throw new Error("Order identifier is missing. Please check your Order History.");
  }

  const response = await apiClient.post(ENDPOINTS.PAYMENT_REINITIALIZE(orderId), {
    method_code: methodCode,
  });

  const payload = response?.data?.data || response?.data || {};

  // Verify-Before-Mint branch: backend proved prior payment already settled or is in-flight.
  // Route straight to /payment/callback?reference=... instead of minting a duplicate charge.
  if ((payload.already_paid || payload.already_in_flight) && payload.reference) {
    return {
      action: "CALLBACK",
      callbackPath: `/payment/callback?reference=${encodeURIComponent(payload.reference)}`,
      reference: payload.reference,
      alreadyPaid: Boolean(payload.already_paid),
      alreadyInFlight: Boolean(payload.already_in_flight),
    };
  }

  const authorizationUrl = payload.authorization_url;

  if (!authorizationUrl) {
    throw new Error(
      payload.message ||
        payload.detail ||
        "Payment gateway link could not be generated. Please try again."
    );
  }

  return {
    action: "PAYSTACK",
    authorizationUrl,
    reference: payload.reference || "",
  };
}



// SECTION 5: OVERPAYMENT RESOLUTION HELPER (WALLET CREDIT / REFUND — BE-ADR-008)

// What this does: Dispatches server-authoritative per-order overpayment credit to Wallet
//                 (never sends a client-computed amount and never fakes success on error).
// In simple English: Hands the cashier your order number so the server verifies the surplus
//                    from PostgreSQL and deposits it into your store-credit wallet.

export async function creditOverpaymentToWallet(orderNumber) {
  if (!orderNumber) {
    throw new Error("Order number is missing. Please refresh and try again.");
  }

  // Empty JSON body per BE-ADR-008: server strictly computes excess from Payment ledger
  const response = await apiClient.post(ENDPOINTS.OVERPAYMENT_WALLET(orderNumber), {});
  const payload = response?.data?.data || response?.data || {};

  return {
    status: "WALLET_CREDITED",
    orderNumber: payload.order_number || orderNumber,
    paymentDiscrepancy: payload.payment_discrepancy || "CREDITED_TO_WALLET",
    creditedAmount: parseFloat(payload.credited_amount) || 0,
    walletBalance: parseFloat(payload.wallet_balance) || 0,
    currency: payload.currency || "NGN",
    alreadyCredited: Boolean(payload.already_credited),
  };
}

export async function submitOverpaymentResolution({ type, orderNumber }) {
  if (type === "WALLET") {
    return creditOverpaymentToWallet(orderNumber);
  }

  if (ENDPOINTS.OVERPAYMENT_REFUND) {
    const endpoint =
      typeof ENDPOINTS.OVERPAYMENT_REFUND === "function"
        ? ENDPOINTS.OVERPAYMENT_REFUND(orderNumber)
        : ENDPOINTS.OVERPAYMENT_REFUND;
    const response = await apiClient.post(endpoint, {});
    const payload = response?.data?.data || response?.data || {};
    return {
      status: "REFUND_REQUESTED",
      orderNumber: payload.order_number || orderNumber,
      paymentDiscrepancy: payload.payment_discrepancy || "REFUND_REQUESTED",
    };
  }

  throw new Error(
    "Automated bank refunds are being finalized. You can credit your surplus to your Atelier Wallet instantly or contact concierge."
  );
}

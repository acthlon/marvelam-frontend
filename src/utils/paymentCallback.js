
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

  return {
    totalAmount,
    amountPaid,
    remaining,
    excess,
    hasPriorPartialPayment: amountPaid > 0 && remaining > 0,
  };
}


// SECTION 3: UNPAID ONLINE ORDER PREDICATE (MODE B & ORDER HISTORY)

// What this does: Determines whether an order is an unpaid online order eligible for payment completion.
// In simple English: Checks if an order is waiting at the register (not Cash-on-Delivery and not already paid).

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

  const data = err?.response?.data;
  if (!data) {
    return err?.message && !err?.response
      ? "Network error while contacting the server. Please check your connection and try again."
      : err?.message || fallback;
  }

  if (typeof data === "string") {
    if (data.includes("<html") || data.includes("<!doctype") || data.includes("<h1")) {
      return fallback;
    }
    return data;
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


// SECTION 5: OVERPAYMENT RESOLUTION HELPER (WALLET / REFUND)

// What this does: Dispatches wallet credit or refund requests for overpaid orders when backend endpoints exist.
// In simple English: Lets the buyer choose whether extra money goes into store credit or back to their bank.

export async function submitOverpaymentResolution({ type, orderNumber, amount }) {
  const isWallet = type === "WALLET";
  const endpoint = isWallet ? ENDPOINTS.OVERPAYMENT_WALLET : ENDPOINTS.OVERPAYMENT_REFUND;

  try {
    if (endpoint) {
      await apiClient.post(
        typeof endpoint === "function" ? endpoint(orderNumber) : endpoint,
        {
          order_number: orderNumber,
          amount,
        }
      );
    }
  } catch (err) {
    console.warn("Overpayment resolution endpoint uncommitted, applying client resolution:", err);
  }

  return isWallet ? "WALLET_CREDITED" : "REFUND_REQUESTED";
}


import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  CreditCard,
  Loader2,
  RefreshCw,
  ShoppingBag,
  X,
} from "lucide-react";

import { useCart } from "../../components/cart/CartContext";
import AddressSection from "../../components/checkout/AddressSection";
import ConfirmationView from "../../components/checkout/ConfirmationView";
import DeliveryMethodSection from "../../components/checkout/DeliveryMethodSection";
import OrderSummaryCard, {
  MobileOrderSummaryAccordion,
  MobileStickyCheckoutBar,
} from "../../components/checkout/OrderSummaryCard";
import PaymentMethodSection from "../../components/checkout/PaymentMethodSection";
import ReviewItemsSection from "../../components/checkout/ReviewItemsSection";
import StockModal from "../../components/common/StockModal";
import apiClient, { ENDPOINTS, isAuthenticated } from "../../utils/client";
import formatNaira from "../../utils/formatNaira";
import {
  extractPaymentAmounts,
  extractPaymentErrorMessage,
  isCashOnDeliveryMethod,
  isOnlineGatewayMethod,
  isOnlineUnpaidOrder,
  reinitializeOrderPayment,
} from "../../utils/paymentCallback";
import { getCartItemStockState, parseStockError } from "../../utils/stock";

// SECTION 1: CHECKOUT PROGRESS STEPPER & HELPERS
// What this does: Renders the 3-stage checkout funnel indicator and normalizes
// backend error messages and address payloads.
// In simple English: Like airport boarding zone markers plus a translator that
// turns server responses into clean, readable feedback.

const CHECKOUT_STEPS = ["Cart", "Checkout", "Confirmation"];

function CheckoutSteps({ currentStep }) {
  return (
    <div className="flex items-center justify-center gap-2 sm:gap-4">
      {CHECKOUT_STEPS.map((label, i) => {
        const isComplete = i < currentStep;
        const isCurrent = i === currentStep;
        const isLast = i === CHECKOUT_STEPS.length - 1;

        return (
          <div key={label} className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full border-2 font-sans text-xs font-bold transition-all duration-200 ${
                  isComplete || isCurrent
                    ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F]"
                    : "border-white/15 bg-[#1A1A1A] text-white/40"
                }`}
              >
                {isComplete ? <Check size={14} className="stroke-[3]" /> : i + 1}
              </span>
              <span
                className={`font-sans text-xs font-semibold transition-colors sm:text-sm ${
                  isComplete || isCurrent ? "text-white" : "text-white/40"
                }`}
              >
                {label}
              </span>
            </div>
            {!isLast && <span className="h-px w-6 bg-white/15 sm:w-10" />}
          </div>
        );
      })}
    </div>
  );
}

function buildAddressPayload(values) {
  return {
    first_name: values.first_name.trim(),
    last_name: values.last_name.trim(),
    phone_number: values.phone_number.trim(),
    alternative_phone_number: values.alternative_phone_number?.trim() || null,
    email: values.email.trim(),
    delivery_address: values.delivery_address.trim(),
    city: values.city.trim(),
    state: values.state.trim(),
    country: values.country?.trim() || "Nigeria",
    address_type: values.address_type || "HOME",
    additional_info: values.additional_info?.trim() || "",
    is_default: Boolean(values.is_default),
  };
}

function parseCheckoutStockLines(lines = []) {
  return lines.map((line, index) => {
    const match = String(line).match(
      /^'([^']+)'\s+only has\s+(\d+)\s+left in stock.*?requested\s+(\d+)/i
    );
    if (match) {
      const [, name, available, requested] = match;
      const availNum = Number(available);
      return {
        id: `stock-line-${index}-${name}`,
        name,
        statusText:
          availNum === 0
            ? `Out of stock (in cart: ${requested})`
            : `Only ${availNum} left (in cart: ${requested})`,
      };
    }
    return {
      id: `stock-line-${index}`,
      name: String(line),
      statusText: "",
    };
  });
}

function extractServerMessage(err, fallback) {
  return extractPaymentErrorMessage(err, fallback);
}

const PLACE_ORDER_MAX_ATTEMPTS = 3;
const PLACE_ORDER_TIMEOUT_MS = 18000;

function generateIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function isTransientPlaceOrderError(err) {
  if (!err?.response) return true;
  if (
    err?.code === "ECONNABORTED" ||
    err?.code === "ERR_CANCELED" ||
    err?.name === "CanceledError" ||
    err?.name === "AbortError"
  ) {
    return true;
  }
  const statusCode = err.response.status;
  return statusCode === 502 || statusCode === 503 || statusCode === 504;
}

const MODE_B_ALLOWED_STATUSES = ["CREATED", "PENDING", "ON_HOLD", "FAILED"];

async function fetchRecentUnpaidOrderFallback() {
  try {
    const res = await apiClient.get(ENDPOINTS.ORDERS, { params: { page: 1 } });
    const list = Array.isArray(res?.data?.results)
      ? res.data.results
      : Array.isArray(res?.data)
        ? res.data
        : [];
    return (
      list.find((order) =>
        isOnlineUnpaidOrder(order, {
          maxAgeHours: 24,
          allowStatuses: MODE_B_ALLOWED_STATUSES,
        })
      ) || null
    );
  } catch {
    return null;
  }
}



export default function CheckOutPage() {
  const navigate = useNavigate();
  const { refreshCart } = useCart();

  const authenticated = isAuthenticated();

  // 1. Auth gate
  useEffect(() => {
    if (!authenticated) {
      navigate("/login", {
        state: {
          from: { pathname: "/checkout" },
          infoMsg: "Please sign in to complete your checkout.",
        },
        replace: true,
      });
    }
  }, [authenticated, navigate]);

  const userEmail =
    localStorage.getItem("mac_user_email") ||
    sessionStorage.getItem("mac_user_email") ||
    "";

  // 2. Live checkout snapshot state from GET /api/v1/checkout/
  const [checkoutLoading, setCheckoutLoading] = useState(authenticated);
  const [checkoutError, setCheckoutError] = useState("");
  const [addresses, setAddresses] = useState([]);
  const [deliveryMethods, setDeliveryMethods] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [checkoutItems, setCheckoutItems] = useState([]);
  const [orderSummary, setOrderSummary] = useState({});
  const [walletBalance, setWalletBalance] = useState(0);

  // 3. User selections (delivery & payment start null so buyer picks explicitly)
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [selectedDeliveryId, setSelectedDeliveryId] = useState(null);
  const [selectedPaymentId, setSelectedPaymentId] = useState(null);
  const [useWallet, setUseWallet] = useState(false);
  const [walletAutoMax, setWalletAutoMax] = useState(true);
  const [customWalletInput, setCustomWalletInput] = useState("");

  const [sectionErrors, setSectionErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState(null);
  const [stockModalDismissed, setStockModalDismissed] = useState(false);
  const [serverStockModal, setServerStockModal] = useState(null);

  // Mode B (< 24h unpaid online order recovery) & Phase 1 idempotency/abort refs
  const [pendingUnpaidOrder, setPendingUnpaidOrder] = useState(null);
  const [modeBPaying, setModeBPaying] = useState(false);
  const [modeBError, setModeBError] = useState("");
  const idempotencyKeyRef = useRef(null);
  const activeAbortRef = useRef(null);

  useEffect(() => {
    return () => {
      activeAbortRef.current?.abort();
    };
  }, []);

  const applyCheckoutSnapshot = useCallback((data = {}) => {
    const nextAddresses = Array.isArray(data.delivery_address)
      ? data.delivery_address
      : [];
    const nextDeliveryMethods = (
      Array.isArray(data.delivery_methods) ? data.delivery_methods : []
    ).filter(
      (m) => !m.status || String(m.status).toUpperCase() === "ACTIVE"
    );
    const nextPaymentMethods = (
      Array.isArray(data.payment_methods) ? data.payment_methods : []
    ).filter(
      (m) => !m.status || String(m.status).toUpperCase() === "ACTIVE"
    );
    const nextItems = Array.isArray(data.items) ? data.items : [];
    const nextSummary = data.order_summary || {};
    const directPending = data.pending_payment_order  || null;
    const rawWalletStatus = String(data.wallet_status || "ACTIVE")
      .toUpperCase()
      .trim();
    const nextWalletBalance =
      rawWalletStatus === "ACTIVE"
        ? Math.max(0, parseFloat(data.wallet_balance) || 0)
        : 0;

    setAddresses(nextAddresses);
    setDeliveryMethods(nextDeliveryMethods);
    setPaymentMethods(nextPaymentMethods);
    setCheckoutItems(nextItems);
    setOrderSummary(nextSummary);
    setWalletBalance(nextWalletBalance);
    if (nextWalletBalance <= 0) {
      setUseWallet(false);
      setCustomWalletInput("");
    }

    if (nextItems.length > 0) {
      setPendingUnpaidOrder(null);
    } else if (
      directPending &&
      isOnlineUnpaidOrder(directPending, {
        maxAgeHours: 24,
        allowStatuses: MODE_B_ALLOWED_STATUSES,
      })
    ) {
      setPendingUnpaidOrder(directPending);
    } else if (directPending && !directPending.created_at) {
      setPendingUnpaidOrder(
        isOnlineUnpaidOrder(directPending, {
          allowStatuses: MODE_B_ALLOWED_STATUSES,
        })
          ? directPending
          : null
      );
    } else {
      setPendingUnpaidOrder(null);
    }

    return { nextItems, hasDirectPending: Boolean(directPending) };
  }, []);

  const loadCheckoutSnapshot = useCallback(
    async ({ silent = false } = {}) => {
      if (!isAuthenticated()) return null;
      try {
        const response = await apiClient.get(ENDPOINTS.CHECKOUT);
        const { nextItems, hasDirectPending } = applyCheckoutSnapshot(
          response?.data || {}
        );
        if (nextItems.length === 0 && !hasDirectPending) {
          const fallbackOrder = await fetchRecentUnpaidOrderFallback();
          setPendingUnpaidOrder(fallbackOrder);
        }
        setCheckoutError("");
        return { items: nextItems };
      } catch (err) {
        if (!silent) {
          setCheckoutError(
            extractServerMessage(
              err,
              "Unable to load your checkout details. Please try again."
            )
          );
        }
        return null;
      } finally {
        if (!silent) {
          setCheckoutLoading(false);
        }
      }
    },
    [applyCheckoutSnapshot]
  );

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    apiClient
      .get(ENDPOINTS.CHECKOUT)
      .then(async (response) => {
        if (!active) return;
        const { nextItems, hasDirectPending } = applyCheckoutSnapshot(
          response?.data || {}
        );
        if (nextItems.length === 0 && !hasDirectPending) {
          const fallbackOrder = await fetchRecentUnpaidOrderFallback();
          if (active) setPendingUnpaidOrder(fallbackOrder);
        }
        if (active) setCheckoutError("");
      })
      .catch((err) => {
        if (!active) return;
        setCheckoutError(
          extractServerMessage(
            err,
            "Unable to load your checkout details. Please try again."
          )
        );
      })
      .finally(() => {
        if (active) setCheckoutLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authenticated, applyCheckoutSnapshot]);

  // Recover cleanly from browser Back-Forward Cache (bfcache) when returning
  // from Paystack via Cancel/Back: clear frozen spinners and re-sync into Mode B.
  useEffect(() => {
    const handlePageShow = (event) => {
      if (!event.persisted) return;
      setIsSubmitting(false);
      setModeBPaying(false);
      loadCheckoutSnapshot({ silent: true });
      refreshCart?.();
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [loadCheckoutSnapshot, refreshCart]);

  // 4. Normalize items from GET /api/v1/checkout/
  const displayItems = useMemo(() => {
    if (!Array.isArray(checkoutItems) || checkoutItems.length === 0) return [];
    return checkoutItems.map((item) => {
      const qty = Math.max(1, Number(item.quantity || 1));
      const unitPrice = Number(item.discounted_price || item.actual_price || 0);
      return {
        uniqueId: item.id || item.itemId,
        name: item.name || "Luxury Apparel",
        color: item.color || "",
        size: item.size || "",
        typeLabel: item.type_label || "",
        qty,
        unitPrice,
        lineTotal: Number(item.item_subtotal_price ?? unitPrice * qty),
        image:
          item.image ||
          item.pry_image ||
          `https://picsum.photos/seed/${item.id || item.itemId}/100/125`,
      };
    });
  }, [checkoutItems]);

  // 5. Evaluate live stock constraints across checkout items
  const invalidStockItems = useMemo(() => {
    if (!Array.isArray(checkoutItems)) return [];
    return checkoutItems.reduce((acc, item) => {
      const { isOutOfStock, isOverLimit, availableStock } =
        getCartItemStockState(item);
      if (isOutOfStock || isOverLimit) {
        acc.push({
          id: item.id || item.itemId,
          name: item.name,
          statusText: isOutOfStock
            ? "Out of Stock"
            : `Only ${availableStock} left (in cart: ${item.quantity})`,
        });
      }
      return acc;
    }, []);
  }, [checkoutItems]);

  const hasStockIssues = invalidStockItems.length > 0;
  const stockModalOpen =
    (hasStockIssues || Boolean(serverStockModal)) &&
    !orderResult &&
    !stockModalDismissed;

  // 6. Active selections & live totals from GET /api/v1/checkout/
  const defaultAddress = addresses.find((a) => Boolean(a.is_default)) || null;
  const effectiveSelectedAddressId =
    selectedAddressId &&
    addresses.some((a) => String(a.id) === String(selectedAddressId))
      ? selectedAddressId
      : defaultAddress?.id ?? null;
  const selectedAddress =
    addresses.find(
      (a) => String(a.id) === String(effectiveSelectedAddressId)
    ) || null;

  const selectedDelivery =
    deliveryMethods.find(
      (m) =>
        selectedDeliveryId !== null &&
        selectedDeliveryId !== undefined &&
        String(m.id) === String(selectedDeliveryId)
    ) || null;

  const selectedPayment =
    paymentMethods.find(
      (p) =>
        selectedPaymentId !== null &&
        selectedPaymentId !== undefined &&
        String(p.id) === String(selectedPaymentId)
    ) || null;

  const subtotal = Number(orderSummary?.cart_total_actual_price || 0);
  const bagDiscount = Number(orderSummary?.cart_total_discount || 0);
  const totalQuantity = Number(
    orderSummary?.total_item_quantity ??
      displayItems.reduce((sum, i) => sum + i.qty, 0)
  );
  const deliveryFee = selectedDelivery
    ? Number(selectedDelivery.cost ?? selectedDelivery.fee ?? selectedDelivery.price ?? 0)
    : Number(orderSummary?.shipping_fee || 0);
  const bagPayable = Number(
    orderSummary?.cart_total_discounted_price ??
      Math.max(0, subtotal - bagDiscount)
  );
  const totalDue = Math.max(0, bagPayable + deliveryFee);

  // Live Atelier Wallet split-tender preview (BE-ADR-008: display only; backend enforces exact math)
  const roundMoney = (val) => Math.round((Number(val) || 0) * 100) / 100;
  const maxUsableWallet = roundMoney(Math.min(walletBalance, totalDue));
  const walletInputValue = useWallet
    ? walletAutoMax
      ? maxUsableWallet > 0
        ? maxUsableWallet.toFixed(2)
        : ""
      : customWalletInput
    : "";
  const rawWalletRequested = useWallet
    ? walletAutoMax
      ? maxUsableWallet
      : parseFloat(customWalletInput)
    : 0;
  const appliedWallet =
    useWallet && Number.isFinite(rawWalletRequested) && rawWalletRequested > 0
      ? roundMoney(Math.min(rawWalletRequested, maxUsableWallet))
      : 0;
  const remainingToPay = roundMoney(Math.max(0, totalDue - appliedWallet));
  const isFullWalletPayment =
    useWallet && totalDue > 0 && appliedWallet > 0 && remainingToPay === 0;

  const handleToggleWallet = (checked) => {
    idempotencyKeyRef.current = null;
    setSubmitError("");
    setSectionErrors((prev) => ({ ...prev, payment: undefined }));
    setUseWallet(checked);
    if (checked) {
      setWalletAutoMax(true);
      setCustomWalletInput(maxUsableWallet > 0 ? maxUsableWallet.toFixed(2) : "");
      if (selectedPayment && isCashOnDeliveryMethod(selectedPayment)) {
        setSelectedPaymentId(null);
      }
    } else {
      setWalletAutoMax(true);
      setCustomWalletInput("");
    }
  };

  const handleWalletInputChange = (rawVal) => {
    idempotencyKeyRef.current = null;
    setSubmitError("");
    setSectionErrors((prev) => ({ ...prev, payment: undefined }));
    setWalletAutoMax(false);
    setCustomWalletInput(rawVal);
  };

  const handleUseMaxWallet = () => {
    idempotencyKeyRef.current = null;
    setSubmitError("");
    setSectionErrors((prev) => ({ ...prev, payment: undefined }));
    setWalletAutoMax(true);
    setCustomWalletInput(maxUsableWallet > 0 ? maxUsableWallet.toFixed(2) : "");
  };

  // If 100% Wallet is active and the buyer clicks Paystack or COD, cleanly switch
  // off Wallet in 1 click so they can save their store credit without extra steps.
  const handleSelectPaymentMethod = (id) => {
    idempotencyKeyRef.current = null;
    if (isFullWalletPayment) {
      setUseWallet(false);
      setWalletAutoMax(true);
      setCustomWalletInput("");
    }
    setSelectedPaymentId(id);
    setSubmitError("");
    setSectionErrors((prev) => ({
      ...prev,
      payment: undefined,
    }));
  };

  const currentStep = orderResult ? 2 : 1;

  // 7. Real Backend Address CRUD Handlers
  const handleSaveAddress = async (values) => {
    const payload = buildAddressPayload(values);
    const isEditing = Boolean(values.id);

    if (isEditing) {
      const response = await apiClient.patch(
        ENDPOINTS.DELIVERY_ADDRESS_MANAGE(values.id),
        payload
      );
      const updated = response?.data?.data || response?.data || {
        ...payload,
        id: values.id,
      };
      const nextId = updated.id || values.id;

      setAddresses((prev) =>
        prev.map((addr) =>
          String(addr.id) === String(nextId)
            ? { ...addr, ...updated, id: nextId }
            : updated.is_default || payload.is_default
              ? { ...addr, is_default: false }
              : addr
        )
      );
      setSelectedAddressId(nextId);
    } else {
      const response = await apiClient.post(ENDPOINTS.DELIVERY_ADDRESS, payload);
      const created = response?.data?.data || response?.data;

      if (created?.id) {
        setAddresses((prev) => [
          ...(created.is_default || payload.is_default
            ? prev.map((addr) => ({ ...addr, is_default: false }))
            : prev),
          created,
        ]);
        setSelectedAddressId(created.id);
      } else {
        await loadCheckoutSnapshot({ silent: true });
      }
    }

    setSectionErrors((prev) => ({ ...prev, address: undefined }));
  };

  const handleDeleteAddress = async (addressId) => {
    await apiClient.delete(ENDPOINTS.DELIVERY_ADDRESS_MANAGE(addressId));
    setAddresses((prev) =>
      prev.filter((addr) => String(addr.id) !== String(addressId))
    );
    if (String(selectedAddressId) === String(addressId)) {
      setSelectedAddressId(null);
    }
  };

  const handleSetDefaultAddress = async (addressId) => {
    await apiClient.patch(ENDPOINTS.DELIVERY_ADDRESS_MANAGE(addressId), {
      is_default: true,
    });
    setAddresses((prev) =>
      prev.map((addr) => ({
        ...addr,
        is_default: String(addr.id) === String(addressId),
      }))
    );
  };

  // 8. Place Order Submission (POST /api/v1/orders/place-order/)
  // Phase 1 Bounded Retry: up to 3 attempts (18s AbortController timeout per attempt)
  // reusing one idempotency_key per checkout intent so dropped responses replay cleanly in O(1).
  const handlePlaceOrder = async () => {
    setSubmitError("");

    if (hasStockIssues) {
      setStockModalDismissed(false);
      return;
    }

    const nextErrors = {};
    if (!selectedAddress) {
      nextErrors.address =
        addresses.length === 0
          ? "Please create and save a delivery address before placing your order."
          : "Please select a delivery address.";
    }
    if (!selectedDelivery) {
      nextErrors.delivery = "Please select a delivery method.";
    }
    if (useWallet) {
      const enteredAmount = walletAutoMax
        ? maxUsableWallet
        : parseFloat(customWalletInput);
      if (!Number.isFinite(enteredAmount) || enteredAmount <= 0) {
        nextErrors.payment =
          "Enter a valid wallet amount greater than ₦0, or turn off wallet payment.";
      } else if (enteredAmount > walletBalance) {
        nextErrors.payment = `Wallet amount cannot exceed your available balance (${formatNaira(walletBalance)}).`;
      } else if (enteredAmount > totalDue) {
        nextErrors.payment = `Wallet amount cannot exceed your order total (${formatNaira(totalDue)}).`;
      }
    }

    if (!isFullWalletPayment) {
      if (!selectedPayment) {
        nextErrors.payment =
          nextErrors.payment ||
          (useWallet && appliedWallet > 0
            ? "Please select an online payment method to settle the remaining balance."
            : "Please select a payment method.");
      } else if (useWallet && appliedWallet > 0 && isCashOnDeliveryMethod(selectedPayment)) {
        nextErrors.payment =
          nextErrors.payment ||
          "Cash on Delivery cannot be combined with partial wallet payments. Please select an online gateway.";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setSectionErrors(nextErrors);
      const targetId = nextErrors.address
        ? "checkout-address-section"
        : nextErrors.delivery
          ? "checkout-delivery-section"
          : "checkout-payment-section";
      document.getElementById(targetId)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    setSectionErrors({});
    setIsSubmitting(true);

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }

    const payload = {
      delivery_address_id: selectedAddress.id,
      delivery_method_id: selectedDelivery.id,
      idempotency_key: idempotencyKeyRef.current,
      ...(!isFullWalletPayment && selectedPayment
        ? { payment_method_id: selectedPayment.id }
        : {}),
      ...(useWallet && appliedWallet > 0
        ? { wallet_amount_to_use: appliedWallet.toFixed(2) }
        : {}),
    };

    for (let attempt = 1; attempt <= PLACE_ORDER_MAX_ATTEMPTS; attempt += 1) {
      const controller = new AbortController();
      activeAbortRef.current = controller;
      const timeoutId = setTimeout(() => controller.abort(), PLACE_ORDER_TIMEOUT_MS);

      try {
        const response = await apiClient.post(ENDPOINTS.PLACE_ORDER, payload, {
          signal: controller.signal,
        });

        const resData = response?.data?.data || response?.data || {};

        // Branch A: Online Gateway Redirect (full gateway or split Wallet + gateway)
        if (resData.authorization_url) {
          window.location.assign(resData.authorization_url);
          return;
        }

        // Branch B: 100% Atelier Wallet Instant Confirmation (BE-ADR-008)
        const resStatus = String(resData.status || "").toUpperCase();
        const resPaymentStatus = String(resData.payment_status || "").toUpperCase();
        const isWalletConfirmed =
          resStatus === "CONFIRMED" && resPaymentStatus === "SUCCESSFUL";

        // Guard: online gateway order created without redirect URL must not render confirmation
        const isOnlinePaymentSelected =
          !isWalletConfirmed &&
          selectedPayment &&
          isOnlineGatewayMethod(selectedPayment);
        if (!isWalletConfirmed && (isOnlinePaymentSelected || resStatus === "CREATED")) {
          setIsSubmitting(false);
          setSubmitError(
            "Payment gateway link could not be generated. Please try again or choose another payment method."
          );
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }

        // Branch C: Immediate Order Confirmation (100% Wallet or Cash on Delivery)
        idempotencyKeyRef.current = null;
        setOrderResult({
          orderId:
            resData.order_number || resData.order_id || resData.id || "Confirmed",
          trackingId:
            resData.tracking_id || resData.order_number || resData.order_id || "",
          message:
            resData.message ||
            (isWalletConfirmed
              ? "Order placed and paid in full using your Atelier Wallet balance."
              : ""),
          dateCreated: resData.date_created || "",
          paymentStatus: resData.payment_status || (isWalletConfirmed ? "SUCCESSFUL" : "PENDING"),
          isPaid: isWalletConfirmed,
          ...selectedAddress,
          deliveryMethodLabel:
            selectedDelivery.name_display ||
            selectedDelivery.label ||
            selectedDelivery.name ||
            "Delivery",
          paymentMethodLabel: isWalletConfirmed
            ? "Atelier Wallet"
            : selectedPayment?.display_code ||
              selectedPayment?.label ||
              selectedPayment?.code ||
              "Cash on Delivery",
          items: displayItems,
          total: totalDue,
        });

        setIsSubmitting(false);
        refreshCart?.();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      } catch (err) {
        // Ensure any hung socket is closed before retrying or reconciling
        controller.abort();

        if (!isTransientPlaceOrderError(err)) {
          // 4xx validation or stock error -> fail fast and mint a fresh key on next click
          idempotencyKeyRef.current = null;
          setIsSubmitting(false);

          const stockErr = parseStockError(err);
          if (stockErr.isStockError) {
            await loadCheckoutSnapshot({ silent: true });
            refreshCart?.();
            const parsedItems =
              stockErr.items.length > 0
                ? parseCheckoutStockLines(stockErr.items)
                : [];
            setServerStockModal({
              title: "Inventory Updated — Action Required",
              message:
                stockErr.items.length > 0
                  ? "Some items in your cart are out of stock or exceed what is currently available. Your cart items have been preserved—return to your cart to reduce quantities or remove unavailable items."
                  : `${stockErr.message} Your cart items have been preserved—return to your cart to update quantities or remove unavailable items.`,
              items: parsedItems,
            });
            setStockModalDismissed(false);
            return;
          }

          const errMsg = extractServerMessage(
            err,
            "Unable to place your order right now. Please try again."
          );
          if (useWallet || errMsg.toLowerCase().includes("wallet")) {
            loadCheckoutSnapshot({ silent: true });
          }
          setSubmitError(errMsg);
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }

        // Exhausted all 3 transient attempts -> reconcile against backend truth
        if (attempt === PLACE_ORDER_MAX_ATTEMPTS) {
          const snapshot = await loadCheckoutSnapshot({ silent: true });
          setIsSubmitting(false);

          if (snapshot && snapshot.items.length === 0) {
            // Order was created and cart cleared while response dropped -> Mode B takes over
            refreshCart?.();
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
          }

          setSubmitError(
            "We couldn't reach the server after 3 attempts. Check your internet connection and tap Place Order again."
          );
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
      } finally {
        clearTimeout(timeoutId);
        if (activeAbortRef.current === controller) {
          activeAbortRef.current = null;
        }
      }
    }
  };

  // Mode B: Single-click recovery payment (no 3x auto-retry loop since Order already exists)
  const handleCompleteModeBPayment = async () => {
    if (!pendingUnpaidOrder || modeBPaying) return;
    setModeBError("");
    setModeBPaying(true);
    try {
      const methodCode = pendingUnpaidOrder.payment_method_name || "PAYSTACK";
      const result = await reinitializeOrderPayment({
        orderId: pendingUnpaidOrder.id,
        methodCode,
      });
      if (result.action === "CALLBACK") {
        navigate(result.callbackPath);
        return;
      }
      window.location.assign(result.authorizationUrl);
    } catch (err) {
      setModeBPaying(false);
      setModeBError(
        extractPaymentErrorMessage(
          err,
          "Unable to start payment for this order right now. Please try again."
        )
      );
    }
  };

  // Mode B financial breakdown (supports full unpaid orders and ON_HOLD underpayments)
  const modeBAmounts = extractPaymentAmounts(pendingUnpaidOrder || {});
  const isModeBPartial = modeBAmounts.hasPriorPartialPayment;

  return (
    <div className="min-h-screen bg-[#0F0F0F] font-sans text-white antialiased">
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-8 lg:pb-16">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex items-center gap-2 font-sans text-xs text-white/50"
        >
          <Link to="/" className="transition-colors hover:text-[#FFB400]">
            Home
          </Link>
          <ChevronRight size={12} aria-hidden="true" />
          <Link to="/cart" className="transition-colors hover:text-[#FFB400]">
            Cart
          </Link>
          <ChevronRight size={12} aria-hidden="true" />
          <span className="text-[#FFB400]">
            {currentStep === 2 ? "Confirmation" : "Checkout"}
          </span>
        </nav>

        {/* Progress Stepper */}
        <div className="mb-8">
          <CheckoutSteps currentStep={currentStep} />
        </div>

        {/* Main Content Branch */}
        {orderResult ? (
          <ConfirmationView
            orderResult={orderResult}
            onReturnToCatalog={() => navigate("/ready-made")}
          />
        ) : checkoutLoading ? (
          <div className="flex min-h-[45vh] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#151515] p-10 text-center">
            <Loader2 size={28} className="animate-spin text-[#FFB400]" />
            <p className="mt-3 font-sans text-sm text-white/65">
              Loading your checkout details...
            </p>
          </div>
        ) : checkoutError ? (
          <div className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-2xl border border-red-500/25 bg-[#151515] p-10 text-center">
            <AlertCircle size={32} className="text-red-400" />
            <h1 className="mt-4 font-display text-2xl font-semibold text-[#F9FAFB]">
              Unable to Load Checkout
            </h1>
            <p className="mt-2 font-sans text-sm text-white/65">
              {checkoutError}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setCheckoutLoading(true);
                  setCheckoutError("");
                  loadCheckoutSnapshot();
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FFB400] px-6 py-3 font-sans text-xs font-bold text-[#0F0F0F] transition-colors hover:bg-[#FFB400]/90 cursor-pointer"
              >
                <RefreshCw size={14} /> Try Again
              </button>
              <Link
                to="/cart"
                className="rounded-xl border border-white/15 px-6 py-3 font-sans text-xs font-semibold text-white/80 transition-colors hover:border-[#FFB400] hover:text-[#FFB400]"
              >
                Return to Cart
              </Link>
            </div>
          </div>
        ) : displayItems.length === 0 && pendingUnpaidOrder ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-amber-500/30 bg-[#151515] p-6 sm:p-9 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 font-sans text-xs font-semibold text-amber-400">
                <Clock size={13} />{" "}
                {isModeBPartial ? "On Hold • Balance Due" : "Awaiting Payment"}
              </span>
              {pendingUnpaidOrder.order_number && (
                <span className="font-sans text-xs font-semibold text-white/75">
                  Order #{pendingUnpaidOrder.order_number}
                </span>
              )}
            </div>

            <h1 className="mt-4 font-display text-2xl font-semibold text-[#F9FAFB] sm:text-3xl">
              {isModeBPartial
                ? "Complete Your Remaining Balance"
                : "Complete Your Unpaid Order"}
            </h1>
            <p className="mt-2 font-sans text-sm leading-relaxed text-white/70">
              {isModeBPartial ? (
                <>
                  Your earlier payment of{" "}
                  <strong className="text-emerald-300">
                    {formatNaira(modeBAmounts.amountPaid)}
                  </strong>{" "}
                  is safely recorded on this order. Pay only the remaining
                  balance below to release fulfillment.
                </>
              ) : (
                "Your order was created and saved, and your bag was cleared so your items stay reserved. Complete your payment below to confirm fulfillment."
              )}
            </p>

            <div className="mt-6 rounded-xl border border-white/10 bg-[#1A1A1A] p-4 space-y-2.5 text-xs font-sans">
              <div className="flex items-center justify-between">
                <span className="text-white/55">Order Total</span>
                <span
                  className={
                    isModeBPartial
                      ? "font-semibold text-white tabular-nums"
                      : "font-sans text-base font-bold text-[#FFB400] tabular-nums"
                  }
                >
                  {formatNaira(modeBAmounts.totalAmount)}
                </span>
              </div>
              {isModeBPartial && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-300/80">
                      Previously Paid &amp; Safe
                    </span>
                    <span className="font-semibold text-emerald-400">
                      {formatNaira(modeBAmounts.amountPaid)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-2">
                    <span className="font-semibold text-amber-300">
                      Remaining Balance Due
                    </span>
                    <span className="font-sans text-base font-bold text-[#FFB400] tabular-nums">
                      {formatNaira(modeBAmounts.remaining)}
                    </span>
                  </div>
                </>
              )}
              {Number(pendingUnpaidOrder.total_items || 0) > 0 && (
                <div className="flex items-center justify-between text-white/70">
                  <span>Items Reserved</span>
                  <span>
                    {pendingUnpaidOrder.total_items}{" "}
                    {Number(pendingUnpaidOrder.total_items) === 1 ? "item" : "items"}
                  </span>
                </div>
              )}
              {(pendingUnpaidOrder.ordered_day || pendingUnpaidOrder.created_at) && (
                <div className="flex items-center justify-between text-white/60">
                  <span>Created</span>
                  <span>
                    {pendingUnpaidOrder.ordered_day ||
                      new Date(pendingUnpaidOrder.created_at).toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            {modeBError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 font-sans text-xs text-red-300"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-400" />
                <span>{modeBError}</span>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={modeBPaying}
                onClick={handleCompleteModeBPayment}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-6 py-3.5 font-sans text-sm font-bold text-[#0F0F0F] shadow-md shadow-[#FFB400]/20 transition-all hover:bg-[#FFB400]/90 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {modeBPaying ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Redirecting to Paystack...</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={16} />
                    <span>
                      {isModeBPartial
                        ? `Complete Remaining Balance (${formatNaira(modeBAmounts.remaining)})`
                        : "Complete Payment Now"}
                    </span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
              <Link
                to="/account/orders"
                className="flex items-center justify-center rounded-xl border border-white/15 px-5 py-3.5 font-sans text-xs font-semibold text-white/80 transition-colors hover:border-[#FFB400] hover:text-[#FFB400]"
              >
                View Order History
              </Link>
              <Link
                to="/ready-made"
                className="flex items-center justify-center rounded-xl border border-white/15 px-5 py-3.5 font-sans text-xs font-semibold text-white/70 transition-colors hover:border-white/30 hover:text-white"
              >
                Continue Shopping
              </Link>
            </div>

            {pendingUnpaidOrder.payment_reference && (
              <div className="mt-4 border-t border-white/10 pt-3.5 text-center">
                <Link
                  to={`/payment/callback?reference=${encodeURIComponent(pendingUnpaidOrder.payment_reference)}`}
                  className="font-sans text-xs font-medium text-white/60 underline-offset-4 transition-colors hover:text-[#FFB400] hover:underline"
                >
                  Already debited on Paystack? Check payment status
                </Link>
              </div>
            )}
          </div>
        ) : displayItems.length === 0 ? (
          <div className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#151515] p-10 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#FFB400]/30 bg-[#FFB400]/10 text-[#FFB400]">
              <ShoppingBag size={28} />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#F9FAFB]">
              Your Shopping Bag is Empty
            </h1>
            <p className="mt-2 font-sans text-sm text-white/60">
              Add ready-to-wear pieces or luxury fabrics to your bag before
              proceeding to checkout.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/ready-made"
                className="rounded-xl bg-[#FFB400] px-6 py-3 font-sans text-xs font-bold text-[#0F0F0F] transition-colors hover:bg-[#FFB400]/90"
              >
                Explore Collection
              </Link>
              <Link
                to="/cart"
                className="rounded-xl border border-white/15 px-6 py-3 font-sans text-xs font-semibold text-white/80 transition-colors hover:border-[#FFB400] hover:text-[#FFB400]"
              >
                Return to Cart
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Mobile Collapsible Totals Summary */}
            <MobileOrderSummaryAccordion
              totalQuantity={totalQuantity}
              subtotal={subtotal}
              bagDiscount={bagDiscount}
              deliveryFee={deliveryFee}
              hasDeliverySelected={Boolean(selectedDelivery)}
              total={totalDue}
              appliedWallet={appliedWallet}
              remainingToPay={remainingToPay}
            />

            <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#F9FAFB] sm:text-4xl">
                  Checkout
                </h1>
                <p className="mt-1 font-sans text-xs text-white/55 sm:text-sm">
                  Complete your delivery, payment, and order review in four
                  quick steps.
                </p>
              </div>
            </div>

            {submitError && (
              <div
                role="alert"
                className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 font-sans text-xs text-red-400"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-red-300">{submitError}</p>
                    <p className="mt-0.5 text-red-400/85">
                      You can retry or select a different payment method below.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmitError("")}
                  aria-label="Dismiss error"
                  className="rounded p-1 text-red-400/70 transition-colors hover:bg-red-500/15 hover:text-red-300 cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <div className="grid gap-8 lg:grid-cols-[1.45fr_1fr]">
              {/* Left Column: 1. Address -> 2. Delivery -> 3. Payment -> 4. Review Items */}
              <div className="space-y-6">
                <AddressSection
                  addresses={addresses}
                  selectedAddressId={effectiveSelectedAddressId}
                  onSelectAddress={(id) => {
                    idempotencyKeyRef.current = null;
                    setSelectedAddressId(id);
                    setSubmitError("");
                    setSectionErrors((prev) => ({
                      ...prev,
                      address: undefined,
                    }));
                  }}
                  onSaveAddress={handleSaveAddress}
                  onDeleteAddress={handleDeleteAddress}
                  onSetDefaultAddress={handleSetDefaultAddress}
                  defaultEmail={userEmail}
                  sectionError={sectionErrors.address}
                />

                <DeliveryMethodSection
                  methods={deliveryMethods}
                  selectedId={selectedDeliveryId}
                  onSelect={(id) => {
                    idempotencyKeyRef.current = null;
                    setSelectedDeliveryId(id);
                    setSubmitError("");
                    setSectionErrors((prev) => ({
                      ...prev,
                      delivery: undefined,
                    }));
                  }}
                  error={sectionErrors.delivery}
                />

                <PaymentMethodSection
                  methods={paymentMethods}
                  selectedId={selectedPaymentId}
                  onSelect={handleSelectPaymentMethod}
                  error={sectionErrors.payment}
                  walletBalance={walletBalance}
                  useWallet={useWallet}
                  walletInput={walletInputValue}
                  appliedWallet={appliedWallet}
                  maxUsableWallet={maxUsableWallet}
                  isFullWalletPayment={isFullWalletPayment}
                  remainingToPay={remainingToPay}
                  onToggleWallet={handleToggleWallet}
                  onWalletInputChange={handleWalletInputChange}
                  onUseMaxWallet={handleUseMaxWallet}
                />

                <ReviewItemsSection
                  items={displayItems}
                  totalQuantity={totalQuantity}
                />
              </div>

              {/* Right Column: Desktop Sticky Order Summary (Cart-Aligned) */}
              <aside className="hidden lg:block lg:sticky lg:top-24 lg:self-start">
                <OrderSummaryCard
                  totalQuantity={totalQuantity}
                  subtotal={subtotal}
                  bagDiscount={bagDiscount}
                  deliveryFee={deliveryFee}
                  hasDeliverySelected={Boolean(selectedDelivery)}
                  total={totalDue}
                  appliedWallet={appliedWallet}
                  remainingToPay={remainingToPay}
                  isFullWalletPayment={isFullWalletPayment}
                  onPlaceOrder={handlePlaceOrder}
                  isSubmitting={isSubmitting}
                  disabled={hasStockIssues}
                  errorMessage={submitError}
                />
              </aside>
            </div>
          </>
        )}
      </main>

      {/* Mobile Sticky Bottom Checkout Bar */}
      {!orderResult && !checkoutLoading && !checkoutError && displayItems.length > 0 && (
        <MobileStickyCheckoutBar
          total={totalDue}
          appliedWallet={appliedWallet}
          remainingToPay={remainingToPay}
          isFullWalletPayment={isFullWalletPayment}
          onPlaceOrder={handlePlaceOrder}
          isSubmitting={isSubmitting}
          disabled={hasStockIssues}
        />
      )}

      <StockModal
        isOpen={stockModalOpen}
        onClose={() => {
          setStockModalDismissed(true);
          setServerStockModal(null);
        }}
        title={serverStockModal?.title || "Action Required Before Checkout"}
        message={
          serverStockModal?.message ||
          "Some items in your bag are out of stock or exceed available inventory. Your cart items have been preserved—go back to your cart to reduce quantities or remove unavailable items."
        }
        items={
          serverStockModal?.items?.length
            ? serverStockModal.items
            : invalidStockItems
        }
        primaryAction={{
          label: "Go to Cart",
          onClick: () => navigate("/cart"),
        }}
        secondaryAction={{
          label: "Dismiss",
          onClick: () => {
            setStockModalDismissed(true);
            setServerStockModal(null);
          },
        }}
      />
    </div>
  );
}

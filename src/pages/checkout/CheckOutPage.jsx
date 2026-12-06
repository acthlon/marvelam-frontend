// ============================================================================
// FILE: src/pages/checkout/CheckOutPage.jsx
// MODULE: Marvelam Apparel & Clothing (MAC) — Standalone Checkout Engine
// ARCHITECTURE: Distraction-Free Checkout (Address -> Delivery -> Payment -> Receipt)
// ============================================================================

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  Check,
  ChevronRight,
  Loader2,
  ShoppingBag,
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
import { isAuthenticated } from "../../utils/client";
import { getCartItemStockState } from "../../utils/stock";

// ============================================================================
// SECTION 1: CHECKOUT STEPPER & PLACEHOLDER OPTION SEEDS (UI PREVIEW)
// ============================================================================
// What this does: Defines the 3-stage progress bar and temporary UI option
// lists for delivery and payment until backend endpoints are wired in Step 2.
// In simple English: Like boarding zone markers and temporary menu cards on
// the counter before the live kitchen feed is plugged in.

const CHECKOUT_STEPS = ["Cart", "Checkout", "Confirmation"];

const PREVIEW_DELIVERY_METHODS = [
  {
    id: "standard",
    code: "standard",
    label: "Standard Delivery",
    eta: "3 – 5 business days",
    fee: 0,
  },
  {
    id: "express",
    code: "express",
    label: "Express Delivery",
    eta: "1 – 2 business days",
    fee: 4500,
  },
];

const PREVIEW_PAYMENT_METHODS = [
  {
    id: "card",
    code: "card",
    label: "Pay with Card",
    copy: "Secured by Paystack",
    is_card: true,
  },
  {
    id: "pod",
    code: "pod",
    label: "Pay on Delivery",
    copy: "Cash, POS, or instant transfer",
    is_card: false,
  },
];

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



export default function CheckOutPage() {
  const navigate = useNavigate();
  const { cartItems, cartSummary, loading: cartLoading, refreshCart } =
    useCart();

  // 1. Auth gate
  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login", {
        state: {
          from: { pathname: "/checkout" },
          infoMsg: "Please sign in to complete your checkout.",
        },
        replace: true,
      });
    }
  }, [navigate]);

  const userEmail =
    localStorage.getItem("mac_user_email") ||
    sessionStorage.getItem("mac_user_email") ||
    "";

  // 2. Address book & selection state (ready for backend address CRUD wiring)
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  // 3. Delivery & payment selections (unselected by default so buyer picks explicitly)
  const [deliveryMethods] = useState(PREVIEW_DELIVERY_METHODS);
  const [selectedDeliveryId, setSelectedDeliveryId] = useState(null);

  const [paymentMethods] = useState(PREVIEW_PAYMENT_METHODS);
  const [selectedPaymentId, setSelectedPaymentId] = useState(null);

  const [sectionErrors, setSectionErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState(null);
  const [stockModalDismissed, setStockModalDismissed] = useState(false);

  // 4. Normalize live CartContext items
  const displayItems = useMemo(() => {
    if (!Array.isArray(cartItems) || cartItems.length === 0) return [];
    return cartItems.map((item) => {
      const qty = Math.max(1, Number(item.quantity || 1));
      const unitPrice = Number(item.discounted_price || item.actual_price || 0);
      return {
        uniqueId: item.itemId || item.id,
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
          `https://picsum.photos/seed/${item.itemId || item.id}/100/125`,
      };
    });
  }, [cartItems]);

  // 5. Evaluate live stock constraints across bag items
  const invalidStockItems = useMemo(() => {
    if (!Array.isArray(cartItems)) return [];
    return cartItems.reduce((acc, item) => {
      const { isOutOfStock, isOverLimit, availableStock } =
        getCartItemStockState(item);
      if (isOutOfStock || isOverLimit) {
        acc.push({
          id: item.itemId || item.id,
          name: item.name,
          statusText: isOutOfStock
            ? "Out of Stock"
            : `Only ${availableStock} left (in cart: ${item.quantity})`,
        });
      }
      return acc;
    }, []);
  }, [cartItems]);

  const hasStockIssues = invalidStockItems.length > 0;
  const stockModalOpen = hasStockIssues && !orderResult && !stockModalDismissed;

  // 6. Totals anchored to CartContext summary
  const subtotal = Number(cartSummary?.subTotal || 0);
  const bagDiscount = Number(cartSummary?.totalDiscount || 0);
  const totalQuantity = Number(
    cartSummary?.totalQuantity ||
      displayItems.reduce((sum, i) => sum + i.qty, 0)
  );
  const selectedDelivery = deliveryMethods.find(
    (m) => String(m.id) === String(selectedDeliveryId)
  );
  const selectedPayment = paymentMethods.find(
    (p) => String(p.id) === String(selectedPaymentId)
  );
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

  const deliveryFee = Number(
    selectedDelivery?.fee ?? selectedDelivery?.price ?? 0
  );
  const bagPayable = Number(
    cartSummary?.totalDiscountedPrice ?? Math.max(0, subtotal - bagDiscount)
  );
  const totalDue = Math.max(0, bagPayable + deliveryFee);

  const currentStep = orderResult ? 2 : 1;

  // 7. Local Address CRUD handlers (to be connected to backend address endpoints)
  const handleSaveAddress = (payload) => {
    const isEditing = Boolean(payload.id);
    const nextId = payload.id || `addr-${Date.now()}`;
    const shouldBeDefault = Boolean(payload.is_default);

    setAddresses((prev) =>
      isEditing
        ? prev.map((addr) =>
            addr.id === nextId
              ? { ...payload, id: nextId, is_default: shouldBeDefault }
              : shouldBeDefault
                ? { ...addr, is_default: false }
                : addr
          )
        : [
            ...(shouldBeDefault
              ? prev.map((addr) => ({ ...addr, is_default: false }))
              : prev),
            { ...payload, id: nextId, is_default: shouldBeDefault },
          ]
    );

    setSelectedAddressId(nextId);
    setSectionErrors((prev) => ({ ...prev, address: undefined }));
  };

  const handleDeleteAddress = (id) => {
    setAddresses((prev) => prev.filter((addr) => addr.id !== id));
    if (String(selectedAddressId) === String(id)) {
      setSelectedAddressId(null);
    }
  };

  const handleSetDefaultAddress = (id) => {
    setAddresses((prev) =>
      prev.map((addr) => ({
        ...addr,
        is_default: addr.id === id,
      }))
    );
  };

  // 8. Place Order Gate (UI validation ready for ENDPOINTS.CHECKOUT wiring)
  const handlePlaceOrder = () => {
    if (hasStockIssues) {
      setStockModalDismissed(false);
      return;
    }

    const nextErrors = {};
    if (!selectedAddress) {
      nextErrors.address =
        addresses.length === 0
          ? "Please save a delivery address before placing your order."
          : "Please select a delivery address.";
    }
    if (!selectedDelivery) {
      nextErrors.delivery = "Please select a delivery method.";
    }
    if (!selectedPayment) {
      nextErrors.payment = "Please select a payment method.";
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

    // Preview transition until backend checkout payload/response contract is wired
    setTimeout(() => {
      const generatedId = `MAC-${Math.floor(10000 + Math.random() * 90000)}`;
      setOrderResult({
        orderId: generatedId,
        ...selectedAddress,
        deliveryMethodLabel:
          selectedDelivery.label || selectedDelivery.name || "Standard Delivery",
        paymentMethodLabel:
          selectedPayment.label || selectedPayment.name || "Pay with Card",
        items: displayItems,
        total: totalDue,
      });
      setIsSubmitting(false);
      refreshCart?.();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 500);
  };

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
        ) : cartLoading && displayItems.length === 0 ? (
          <div className="flex min-h-[45vh] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#151515] p-10 text-center">
            <Loader2 size={28} className="animate-spin text-[#FFB400]" />
            <p className="mt-3 font-sans text-sm text-white/65">
              Loading your bag details...
            </p>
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
            />

            <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#F9FAFB] sm:text-4xl">
                  Checkout
                </h1>
                <p className="mt-1 font-sans text-xs text-white/55 sm:text-sm">
                  Complete your delivery, payment, and order review in four quick steps.
                </p>
              </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-[1.45fr_1fr]">
              {/* Left Column: 1. Address -> 2. Delivery -> 3. Payment -> 4. Review Items */}
              <div className="space-y-6">
                <AddressSection
                  addresses={addresses}
                  selectedAddressId={effectiveSelectedAddressId}
                  onSelectAddress={(id) => {
                    setSelectedAddressId(id);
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
                    setSelectedDeliveryId(id);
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
                  onSelect={(id) => {
                    setSelectedPaymentId(id);
                    setSectionErrors((prev) => ({
                      ...prev,
                      payment: undefined,
                    }));
                  }}
                  error={sectionErrors.payment}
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
                  onPlaceOrder={handlePlaceOrder}
                  isSubmitting={isSubmitting}
                  disabled={hasStockIssues}
                />
              </aside>
            </div>
          </>
        )}
      </main>

      {/* Mobile Sticky Bottom Checkout Bar */}
      {!orderResult && displayItems.length > 0 && (
        <MobileStickyCheckoutBar
          total={totalDue}
          onPlaceOrder={handlePlaceOrder}
          isSubmitting={isSubmitting}
          disabled={hasStockIssues}
        />
      )}

      <StockModal
        isOpen={stockModalOpen}
        onClose={() => setStockModalDismissed(true)}
        title="Action Required Before Checkout"
        message="Some items in your bag are out of stock or exceed available inventory. Please update your bag before placing your order."
        items={invalidStockItems}
        primaryAction={{
          label: "Return to Cart",
          onClick: () => navigate("/cart"),
        }}
      />
    </div>
  );
}

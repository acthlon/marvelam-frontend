import { Banknote, Check, CreditCard, Lock } from "lucide-react";
import { PaymentBadges } from "../common/PaymentGatewayBadge";

// ============================================================================
// SECTION 1: PAYMENT METHOD SELECTOR
// ============================================================================
// What this does: Displays selectable payment options returned by GET /api/v1/checkout/
// (`id`, `code`, `display_code`, `description`, `status`) with contextual security notes.
// In simple English: The checkout register where the buyer chooses between online
// Paystack gateway or Cash/POS on Delivery.

function isCashOnDelivery(option) {
  const key = String(
    option?.code || option?.display_code || option?.label || ""
  ).toLowerCase();
  return (
    key.includes("cash") || key.includes("pod") || key.includes("delivery")
  );
}

function isOnlineGateway(option) {
  const key = String(
    option?.code || option?.display_code || option?.label || ""
  ).toLowerCase();
  return (
    option?.is_card === true ||
    key.includes("paystack") ||
    key.includes("card")
  );
}

export default function PaymentMethodSection({
  methods = [],
  selectedId,
  onSelect,
  isLoading = false,
  error = "",
}) {
  const selectedMethod = methods.find(
    (m) =>
      selectedId !== null &&
      selectedId !== undefined &&
      String(m.id) === String(selectedId)
  );
  const isCardSelected = selectedMethod ? isOnlineGateway(selectedMethod) : false;

  return (
    <section
      id="checkout-payment-section"
      className="rounded-2xl border border-white/10 bg-[#151515] p-5 sm:p-6 shadow-sm"
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-sans text-xs font-semibold transition-colors ${
            selectedMethod
              ? "border-[#FFB400]/60 bg-[#FFB400]/10 text-[#FFB400]"
              : "border-white/15 bg-[#1E1E1E] text-white/80"
          }`}
        >
          3
        </span>
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-medium text-[#F9FAFB]">
            Payment Method
          </h2>
          <p className="font-sans text-xs text-white/50">
            All transactions are encrypted and verified
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 font-sans text-xs text-red-400">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="mt-5 space-y-2.5">
          {[1, 2].map((key) => (
            <div
              key={key}
              className="h-16 w-full animate-pulse rounded-xl border border-white/10 bg-[#1A1A1A]"
            />
          ))}
        </div>
      ) : methods.length === 0 ? (
        <p className="mt-5 rounded-xl border border-white/10 bg-[#1A1A1A] p-4 font-sans text-xs text-white/55">
          No payment methods are currently available.
        </p>
      ) : (
        <div className="mt-5 space-y-3">
          {methods.map((option) => {
            const isActive =
              selectedId !== null &&
              selectedId !== undefined &&
              String(selectedId) === String(option.id);
            const Icon = isCashOnDelivery(option) ? Banknote : CreditCard;
            const showCardBadges = isOnlineGateway(option);
            const title =
              option.display_code || option.label || option.name || option.code;
            const subtitle = option.description || option.copy;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onSelect(option.id)}
                aria-pressed={isActive}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all duration-150 cursor-pointer ${
                  isActive
                    ? "border-[#FFB400]/80 bg-white/[0.04]"
                    : "border-white/12 bg-[#1A1A1A]/70 hover:border-white/30"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      isActive
                        ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F]"
                        : "border-white/30 bg-transparent"
                    }`}
                  >
                    {isActive && <Check size={12} className="stroke-[3]" />}
                  </span>
                  <Icon
                    size={18}
                    className={`shrink-0 ${
                      isActive ? "text-[#FFB400]" : "text-white/55"
                    }`}
                  />
                  <div>
                    <span className="block font-sans text-sm font-semibold text-white">
                      {title}
                    </span>
                    {subtitle && (
                      <span className="block font-sans text-xs text-white/50">
                        {subtitle}
                      </span>
                    )}
                  </div>
                </div>

                {showCardBadges && (
                  <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
                    <PaymentBadges />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Contextual Security Note */}
      {selectedMethod && (
        <div className="mt-4 rounded-xl border border-white/10 bg-[#1A1A1A] px-4 py-3 font-sans text-xs text-white/70">
          {isCardSelected ? (
            <>
              <p className="mb-1 flex items-center gap-1.5 font-semibold text-white/90">
                <Lock size={13} className="text-white/60" /> 100% Secure Gateway
              </p>
              You will be redirected to Paystack&apos;s encrypted checkout page
              to complete your card, bank transfer, or USSD payment safely.
            </>
          ) : (
            <p>
              {selectedMethod.description ||
                "Pay with cash or POS machine upon delivery at your doorstep."}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

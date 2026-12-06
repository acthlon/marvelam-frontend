import { Banknote, Check, CreditCard, Lock } from "lucide-react";
import { PaymentBadges } from "../common/PaymentGatewayBadge";



function resolvePaymentIcon(option) {
  const key = String(option.code || option.id || option.label || "").toLowerCase();
  if (key.includes("pod") || key.includes("delivery") || key.includes("cash")) {
    return Banknote;
  }
  return CreditCard;
}

export default function PaymentMethodSection({
  methods = [],
  selectedId,
  onSelect,
  isLoading = false,
  error = "",
}) {
  const selectedMethod = methods.find(
    (m) => String(m.id) === String(selectedId)
  );
  const selectedKey = String(
    selectedMethod?.code || selectedMethod?.id || ""
  ).toLowerCase();
  const isCardSelected =
    selectedMethod?.is_card ??
    (selectedKey.includes("card") || selectedKey.includes("paystack"));

  return (
    <section
      id="checkout-payment-section"
      className="rounded-2xl border border-white/10 bg-[#151515] p-5 sm:p-6 shadow-sm"
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-sans text-xs font-semibold transition-colors ${
            selectedId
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
            const isActive = String(selectedId) === String(option.id);
            const Icon = resolvePaymentIcon(option);
            const optKey = String(
              option.code || option.id || option.label || ""
            ).toLowerCase();
            const showCardBadges =
              option.is_card ??
              (optKey.includes("card") || optKey.includes("paystack"));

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
                      {option.label || option.name}
                    </span>
                    {(option.copy || option.description) && (
                      <span className="block font-sans text-xs text-white/50">
                        {option.copy || option.description}
                      </span>
                    )}
                  </div>
                </div>

                {showCardBadges && (
                  <div className="hidden sm:flex items-center gap-1.5 shrink-0">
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
              to complete your card or bank transfer payment safely.
            </>
          ) : (
            <p>
              Pay with cash, POS card, or instant bank transfer when your order
              arrives at your doorstep.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

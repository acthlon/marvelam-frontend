import { Banknote, Check, CreditCard, Lock, Wallet } from "lucide-react";
import formatNaira from "../../utils/formatNaira";
import {
  isCashOnDeliveryMethod,
  isOnlineGatewayMethod,
} from "../../utils/paymentCallback";
import { PaymentBadges } from "../common/PaymentGatewayBadge";

// ============================================================================
// SECTION 1: PAYMENT METHOD & WALLET SPLIT SELECTOR (BE-ADR-008)
// ============================================================================
// What this does: Displays optional Atelier Wallet toggle + custom spend input alongside
//                 selectable payment methods returned by GET /api/v1/checkout/.
// In simple English: Lets the buyer pay with store credit (all or part) and choose an
//                    online gateway for any unpaid remainder.

export default function PaymentMethodSection({
  methods = [],
  selectedId,
  onSelect,
  isLoading = false,
  error = "",
  walletBalance = 0,
  useWallet = false,
  walletInput = "",
  appliedWallet = 0,
  maxUsableWallet = 0,
  isFullWalletPayment = false,
  remainingToPay = 0,
  onToggleWallet,
  onWalletInputChange,
  onUseMaxWallet,
}) {
  const selectedMethod = methods.find(
    (m) =>
      selectedId !== null &&
      selectedId !== undefined &&
      String(m.id) === String(selectedId)
  );
  const isCardSelected = selectedMethod
    ? isOnlineGatewayMethod(selectedMethod)
    : false;
  const hasWalletFunds = walletBalance > 0;
  const isStepComplete = isFullWalletPayment || Boolean(selectedMethod);

  return (
    <section
      id="checkout-payment-section"
      className="rounded-2xl border border-white/10 bg-[#151515] p-5 sm:p-6 shadow-sm"
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-sans text-xs font-semibold transition-colors ${
            isStepComplete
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

      {/* Atelier Wallet Credit Control (BE-ADR-008: Full-Card Hitbox + Custom Split Tender) */}
      {!isLoading && hasWalletFunds && (
        <div
          className={`mt-5 overflow-hidden rounded-xl border transition-all duration-150 ${
            useWallet
              ? "border-[#FFB400]/80 bg-[#FFB400]/[0.05]"
              : "border-white/12 bg-[#1A1A1A]/70 hover:border-white/30"
          }`}
        >
          {/* Full-width clickable card header matching Paystack / COD hitbox */}
          <button
            type="button"
            onClick={() => onToggleWallet?.(!useWallet)}
            aria-pressed={useWallet}
            className="flex w-full items-center justify-between gap-3 p-4 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                  useWallet
                    ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F]"
                    : "border-white/30 bg-transparent"
                }`}
              >
                {useWallet && <Check size={12} className="stroke-[3]" />}
              </span>
              <Wallet
                size={18}
                className={`shrink-0 ${
                  useWallet ? "text-[#FFB400]" : "text-white/55"
                }`}
              />
              <div>
                <span className="block font-sans text-sm font-semibold text-white">
                  Pay with Wallet Balance
                </span>
                <span className="block font-sans text-xs text-white/55">
                  Available balance:{" "}
                  <strong className="text-[#FFB400]">
                    {formatNaira(walletBalance)}
                  </strong>
                </span>
              </div>
            </div>

            <span
              className={`rounded-full border px-2.5 py-0.5 font-sans text-[11px] font-semibold transition-colors ${
                useWallet
                  ? "border-[#FFB400]/40 bg-[#FFB400]/15 text-[#FFB400]"
                  : "border-white/10 bg-white/[0.04] text-white/55"
              }`}
            >
              {isFullWalletPayment
                ? "100% Covered"
                : useWallet && appliedWallet > 0
                  ? `-${formatNaira(appliedWallet)}`
                  : "Store Credit"}
            </span>
          </button>

          {useWallet && (
            <div className="space-y-2.5 border-t border-white/10 px-4 pb-4 pt-3.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <label
                  htmlFor="checkout-wallet-amount"
                  className="font-sans text-xs font-medium text-white/75"
                >
                  Amount to spend from wallet (NGN)
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-44">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-sans text-xs font-semibold text-white/45">
                      &#8358;
                    </span>
                    <input
                      id="checkout-wallet-amount"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      max={maxUsableWallet}
                      step="0.01"
                      value={walletInput}
                      onChange={(e) => onWalletInputChange?.(e.target.value)}
                      placeholder={maxUsableWallet.toFixed(2)}
                      className="w-full rounded-lg border border-white/15 bg-[#121212] py-2 pl-7 pr-3 font-sans text-xs font-semibold text-white tabular-nums focus:border-[#FFB400] focus:outline-none"
                    />
                  </div>
                  {maxUsableWallet > 0 && (
                    <button
                      type="button"
                      onClick={onUseMaxWallet}
                      className="shrink-0 rounded-lg border border-[#FFB400]/40 bg-[#FFB400]/10 px-3 py-2 font-sans text-[11px] font-semibold text-[#FFB400] transition-colors hover:bg-[#FFB400]/20 cursor-pointer"
                    >
                      Use Max
                    </button>
                  )}
                </div>
              </div>

              <p className="font-sans text-xs leading-relaxed text-white/65">
                {isFullWalletPayment ? (
                  <>
                    Your wallet covers{" "}
                    <strong className="text-[#FFB400]">100%</strong> of this
                    order ({formatNaira(appliedWallet)}). Any leftover balance
                    stays in your wallet, and your order confirms immediately.
                  </>
                ) : appliedWallet > 0 ? (
                  <>
                    Applying{" "}
                    <strong className="text-white">
                      {formatNaira(appliedWallet)}
                    </strong>{" "}
                    from wallet. Select an online payment method below to settle
                    the remaining{" "}
                    <strong className="text-[#FFB400]">
                      {formatNaira(remainingToPay)}
                    </strong>
                    .
                  </>
                ) : (
                  "Enter an amount above or click Use Max to apply your wallet balance."
                )}
              </p>
            </div>
          )}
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
        <div className="mt-3 space-y-3">
          {methods.map((option) => {
            const isSelected =
              selectedId !== null &&
              selectedId !== undefined &&
              String(selectedId) === String(option.id);
            const isActive = !isFullWalletPayment && isSelected;
            const isCod = isCashOnDeliveryMethod(option);
            const isPartialWalletSplit =
              useWallet && appliedWallet > 0 && !isFullWalletPayment;
            const isDisabledForWalletSplit = isPartialWalletSplit && isCod;
            const Icon = isCod ? Banknote : CreditCard;
            const showCardBadges = isOnlineGatewayMethod(option);
            const title =
              option.display_code || option.label || option.name || option.code;
            const subtitle = isDisabledForWalletSplit
              ? "Cash on Delivery cannot be combined with partial wallet payments."
              : isFullWalletPayment
                ? `Order is 100% covered by Wallet — click to pay with ${title} instead.`
                : isPartialWalletSplit && showCardBadges
                  ? `Pay remaining ${formatNaira(remainingToPay)} via ${title}.`
                  : option.description || option.copy;

            return (
              <button
                key={option.id}
                type="button"
                disabled={isDisabledForWalletSplit}
                onClick={() => onSelect(option.id)}
                aria-pressed={isActive}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all duration-150 ${
                  isDisabledForWalletSplit
                    ? "cursor-not-allowed border-white/5 bg-[#161616] opacity-45"
                    : isFullWalletPayment
                      ? "cursor-pointer border-white/10 bg-[#1A1A1A]/50 opacity-65 hover:border-white/30 hover:opacity-100"
                      : isActive
                        ? "cursor-pointer border-[#FFB400]/80 bg-white/[0.04]"
                        : "cursor-pointer border-white/12 bg-[#1A1A1A]/70 hover:border-white/30"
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
      {isFullWalletPayment ? (
        <div className="mt-4 rounded-xl border border-white/10 bg-[#1A1A1A] px-4 py-3 font-sans text-xs text-white/65">
          <p className="flex items-center gap-1.5 font-semibold text-white/90">
            <Lock size={13} className="text-[#FFB400]" /> Instant Atelier Wallet
            Checkout
          </p>
          <p className="mt-1">
            Only {formatNaira(appliedWallet)} will be deducted from your wallet.
            Want to save your wallet credit? Simply click any payment method
            above instead.
          </p>
        </div>
      ) : (
        selectedMethod && (
          <div className="mt-4 rounded-xl border border-white/10 bg-[#1A1A1A] px-4 py-3 font-sans text-xs text-white/70">
            {isCardSelected ? (
              <>
                <p className="mb-1 flex items-center gap-1.5 font-semibold text-white/90">
                  <Lock size={13} className="text-white/60" /> 100% Secure
                  Gateway
                </p>
                {appliedWallet > 0
                  ? `You will be redirected to our encrypted checkout gateway to pay only the remaining ${formatNaira(remainingToPay)} safely.`
                  : "You will be redirected to our encrypted checkout gateway to complete your card, bank transfer, or USSD payment safely."}
              </>
            ) : (
              <p>
                {selectedMethod.description ||
                  "Pay with cash or POS machine upon delivery at your doorstep."}
              </p>
            )}
          </div>
        )
      )}
    </section>
  );
}

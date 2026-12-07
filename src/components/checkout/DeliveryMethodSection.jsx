import { Check, Truck, Zap } from "lucide-react";
import formatNaira from "../../utils/formatNaira";

// ============================================================================
// SECTION 1: DELIVERY METHOD SELECTOR
// ============================================================================
// What this does: Renders selectable shipping tiers returned by GET /api/v1/checkout/
// (`id`, `name`, `name_display`, `description`, `cost`, `estimated_date`, `status`).
// In simple English: Like choosing between standard, express, or priority courier
// at the counter, where each option shows its arrival window and exact cost.

export default function DeliveryMethodSection({
  methods = [],
  selectedId,
  onSelect,
  isLoading = false,
  error = "",
}) {
  return (
    <section
      id="checkout-delivery-section"
      className="rounded-2xl border border-white/10 bg-[#151515] p-5 sm:p-6 shadow-sm"
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-sans text-xs font-semibold transition-colors ${
            selectedId !== null && selectedId !== undefined
              ? "border-[#FFB400]/60 bg-[#FFB400]/10 text-[#FFB400]"
              : "border-white/15 bg-[#1E1E1E] text-white/80"
          }`}
        >
          2
        </span>
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-medium text-[#F9FAFB]">
            Delivery Method
          </h2>
          <p className="font-sans text-xs text-white/50">
            Choose your preferred dispatch speed
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 font-sans text-xs text-red-400">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {[1, 2].map((key) => (
            <div
              key={key}
              className="h-24 w-full animate-pulse rounded-xl border border-white/10 bg-[#1A1A1A]"
            />
          ))}
        </div>
      ) : methods.length === 0 ? (
        <p className="mt-5 rounded-xl border border-white/10 bg-[#1A1A1A] p-4 font-sans text-xs text-white/55">
          No delivery options are currently available.
        </p>
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {methods.map((option) => {
            const isSelected =
              selectedId !== null &&
              selectedId !== undefined &&
              String(selectedId) === String(option.id);
            const title = option.name_display || option.label || option.name;
            const keyStr = String(option.name || title || "").toLowerCase();
            const isPriority =
              keyStr.includes("express") || keyStr.includes("premium");
            const fee = Number(
              option.cost ?? option.fee ?? option.price ?? 0
            );
            const timing =
              option.estimated_date || option.eta || option.description;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onSelect(option.id)}
                aria-pressed={isSelected}
                className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? "border-[#FFB400]/80 bg-white/[0.04]"
                    : "border-white/12 bg-[#1A1A1A]/70 hover:border-white/30"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      isSelected
                        ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F]"
                        : "border-white/30 bg-transparent"
                    }`}
                  >
                    {isSelected && <Check size={12} className="stroke-[3]" />}
                  </span>

                  <div>
                    <div className="flex items-center gap-1.5">
                      {isPriority ? (
                        <Zap
                          size={14}
                          className={
                            isSelected ? "text-[#FFB400]" : "text-white/55"
                          }
                        />
                      ) : (
                        <Truck
                          size={14}
                          className={
                            isSelected ? "text-[#FFB400]" : "text-white/55"
                          }
                        />
                      )}
                      <span className="font-sans text-sm font-semibold text-white">
                        {title}
                      </span>
                    </div>
                    {option.description && (
                      <p className="mt-1 font-sans text-xs text-white/55">
                        {option.description}
                      </p>
                    )}
                    {timing && timing !== option.description && (
                      <p className="mt-1 font-sans text-[11px] text-white/45">
                        {timing}
                      </p>
                    )}
                  </div>
                </div>

                <span
                  className={`shrink-0 font-sans text-sm font-semibold ${
                    isSelected ? "text-[#FFB400]" : "text-white/90"
                  }`}
                >
                  {fee === 0 ? "Free" : formatNaira(fee)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

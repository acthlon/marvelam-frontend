import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

/**
 * Shared dark/gold alert dialog for PDP Out-of-Stock notices and
 * Cart Checkout-Blocked stock validation prompts.
 */
export default function StockModal({
  isOpen,
  onClose,
  title,
  message,
  items = [],
  primaryAction,
  secondaryAction,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stock-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-white/15 bg-[#151515] p-6 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-full p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10 text-red-400">
          <AlertTriangle size={24} />
        </div>

        <h3
          id="stock-modal-title"
          className="text-center font-display text-2xl font-semibold text-[#F9FAFB]"
        >
          {title}
        </h3>

        <p className="mt-2.5 text-center font-sans text-sm leading-relaxed text-white/70">
          {message}
        </p>

        {items.length > 0 && (
          <ul className="mt-4 max-h-40 space-y-2 overflow-y-auto rounded-lg border border-white/10 bg-[#0F0F0F] p-3">
            {items.map((item, index) => (
              <li
                key={item.id || `${item.name}-${index}`}
                className="flex items-center justify-between gap-2 font-sans text-xs"
              >
                <span
                  className={
                    item.statusText
                      ? "truncate text-white/85"
                      : "leading-relaxed text-white/85"
                  }
                >
                  {item.name}
                </span>
                {item.statusText && (
                  <span className="shrink-0 font-semibold text-red-400">
                    {item.statusText}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          {secondaryAction && (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="flex-1 rounded-lg border border-white/15 bg-white/[0.03] px-4 py-3 font-sans text-xs font-semibold text-white/85 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] cursor-pointer"
            >
              {secondaryAction.label}
            </button>
          )}

          {primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="flex-1 rounded-lg bg-[#FFB400] px-4 py-3 font-sans text-xs font-bold text-[#0F0F0F] transition-colors hover:bg-[#FFB400]/90 cursor-pointer"
            >
              {primaryAction.label}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

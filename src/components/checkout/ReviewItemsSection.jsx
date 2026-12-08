import { useState } from "react";
import { ChevronDown, ChevronUp, Pencil, ShoppingBag } from "lucide-react";
import { Link } from "react-router";
import formatNaira from "../../utils/formatNaira";


export default function ReviewItemsSection({ items = [], totalQuantity = 0 }) {
  const [expanded, setExpanded] = useState(true);

  return (
    <section
      id="checkout-items-section"
      className="rounded-2xl border border-white/10 bg-[#151515] p-5 sm:p-6 shadow-sm"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#FFB400]/60 bg-[#FFB400]/10 font-sans text-xs font-semibold text-[#FFB400]">
            4
          </span>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-medium text-[#F9FAFB]">
              Review Your Items
            </h2>
            <p className="font-sans text-xs text-white/50">
              {totalQuantity} {totalQuantity === 1 ? "item" : "items"} ready for
              dispatch
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1A1A1A] px-3 py-1.5 font-sans text-xs font-semibold text-white/80 transition-colors hover:border-[#FFB400] hover:text-[#FFB400]"
          >
            <Pencil size={12} /> Edit Bag
          </Link>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label={expanded ? "Collapse items" : "Expand items"}
            className="rounded-lg border border-white/15 bg-[#1A1A1A] p-1.5 text-white/70 transition-colors hover:border-white/30 hover:text-white cursor-pointer"
          >
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {/* Items List */}
      {expanded && (
        <div className="mt-5 divide-y divide-white/10 rounded-xl border border-white/10 bg-[#1A1A1A]/60">
          {items.length === 0 ? (
            <div className="flex items-center justify-center gap-2 p-6 text-xs text-white/50">
              <ShoppingBag size={15} /> Your bag is empty.
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.uniqueId}
                className="flex items-center gap-3.5 p-3.5 sm:gap-4 sm:p-4"
              >
                <div className="relative shrink-0">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-16 w-14 rounded-lg bg-neutral-800 object-cover sm:h-20 sm:w-16"
                  />
                  <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#FFB400] px-1.5 font-mono text-xs font-bold leading-none text-[#0F0F0F] ring-2 ring-[#151515] shadow-sm tabular-nums">
                    {item.qty}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 font-sans text-sm font-medium text-white/95">
                    {item.name}
                  </p>
                  <p className="mt-0.5 line-clamp-1 font-sans text-xs text-white/50">
                    {[
                      item.color ? `Color: ${item.color}` : "",
                      item.size ? `Size: ${item.size}` : "",
                      item.typeLabel,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="mt-1 font-sans text-xs text-white/55">
                    Qty: <span className="font-semibold text-white">{item.qty}</span>
                    {item.unitPrice > 0 && (
                      <span> &times; {formatNaira(item.unitPrice)}</span>
                    )}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="font-sans text-sm font-semibold text-[#FFB400]">
                    {formatNaira(item.lineTotal)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}

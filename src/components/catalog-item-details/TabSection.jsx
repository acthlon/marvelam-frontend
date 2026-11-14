import InfoTab from "./InfoTab"; 
import ReviewsTab from "./ReviewTab";


import { useState } from "react";

const TABS = ["Description", "Details", "Fabric & Care", "Shipping & Returns"];


const t = {
  page: "bg-[#0F0F0F] text-white",
  heading: "text-[#F9FAFB]",
  strong: "text-white",
  body: "text-white/60",
  muted: "text-white/50",
  faint: "text-white/35",
  border: "border-white/10",
  divide: "divide-white/10",
  card: "border-white/10 bg-[#151515]",
  well: "bg-[#1A1A1A]",
  field: "border-white/15 bg-[#1A1A1A] text-white placeholder:text-white/40",
  chip: "border-white/15 text-white/70 hover:border-white/40",
  thumbIdle: "border-white/10 hover:border-white/30",
  floatBtn: "border-white/25 bg-[#0F0F0F]/90 text-white",
  bar: "border-white/10 bg-[#0F0F0F]/95",
};


const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFB400]";

const hideScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

export default function TabsSection({
  description,
  details,
  fabricCare,
  reviewsData,
}) {
  const reviewCount = reviewsData?.review_count || 0;
  const allTabs = [...TABS, `Reviews (${reviewCount})`];
  const [active, setActive] = useState(allTabs[0]);

  return (
    <section
      id="reviews"
      className={`mt-10 scroll-mt-32 rounded-xl border p-5 sm:p-8 ${t.card}`}
    >
      <div
        role="tablist"
        className={`-mx-1 flex gap-x-7 overflow-x-auto border-b px-1 ${t.border} ${hideScrollbar}`}
      >
        {allTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={active === tab}
            onClick={() => setActive(tab)}
            className={`shrink-0 whitespace-nowrap border-b-2 pb-3 font-sans text-xs font-semibold uppercase tracking-wide transition-colors duration-150 ${focusRing} ${
              active === tab
                ? "border-[#FFB400] text-[#FFB400]"
                : `border-transparent ${t.muted} hover:opacity-80`
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="pt-6" role="tabpanel">
        {active.startsWith("Reviews") ? (
          <ReviewsTab reviewsData={reviewsData} />
        ) : (
          <InfoTab
            tab={active}
            description={description}
            details={details}
            fabricCare={fabricCare}
          />
        )}
      </div>
    </section>
  );
}

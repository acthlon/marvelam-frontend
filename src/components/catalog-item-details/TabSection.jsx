import InfoTab from "./InfoTab"; 
import ReviewsTab from "./ReviewTab";


import { useState } from "react";


import {theme,focusRing,hideScrollbar,TABS} from "../../utils/theme"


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
      className={`mt-10 scroll-mt-32 rounded-xl border p-5 sm:p-8 ${theme.card}`}
    >
      <div
        role="tablist"
        className={`-mx-1 flex gap-x-7 overflow-x-auto border-b px-1 ${theme.border} ${hideScrollbar}`}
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
                : `border-transparent ${theme.muted} hover:opacity-80`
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

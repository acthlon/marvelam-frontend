import { ItemCard } from "./ItemCard";
import { useRef } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { theme, focusRing, hideScrollbar } from "../../utils/theme";

export default function RelatedItems({ similarProducts }) {
  const scrollRef = useRef(null);

  if (!similarProducts || similarProducts.length === 0) return null;

  const handleScroll = (direction) => {
    scrollRef.current?.scrollBy({
      left: direction === "left" ? -280 : 280,
      behavior: "smooth",
    });
  };

  const arrowClass = `absolute top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border shadow-lg backdrop-blur-md transition-all hover:scale-110 hover:border-[#FFB400] hover:bg-[#FFB400] hover:text-[#0F0F0F] sm:flex ${theme.floatBtn} ${focusRing}`;

  return (
    <section className="mt-14" aria-labelledby="related-title">
      <div className="flex items-center gap-4">
        <span className="h-px flex-1 bg-white/10" />
        <h2
          id="related-title"
          className="whitespace-nowrap font-sans text-xs font-semibold uppercase tracking-[0.2em] text-[#FFB400]"
        >
          You May Also Like
        </h2>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <div className="relative mt-6">
        <button
          type="button"
          onClick={() => handleScroll("left")}
          aria-label="Previous products"
          className={`${arrowClass} -left-3`}
        >
          <ChevronLeft size={22} />
        </button>

        <div
          ref={scrollRef}
          className={`-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-4 sm:mx-0 sm:gap-5 sm:px-2 ${hideScrollbar}`}
        >
          {similarProducts.map((item) => (
            <div key={item.id} className="w-40 shrink-0 snap-start sm:w-56">
              <ItemCard item={item} />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => handleScroll("right")}
          aria-label="Next products"
          className={`${arrowClass} -right-3`}
        >
          <ChevronRight size={22} />
        </button>
      </div>
    </section>
  );
}

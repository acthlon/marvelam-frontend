import { Link } from "react-router";
import { useRef } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { resolveCategoryRoute } from "../../utils/routeMapper";

export function ReadyMadeCategory({ productCategories = [] }) {
  const scrollRef = useRef(null);


  const handleScroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = direction === "left" ? -320 : 320;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  return (
    <section className="mx-auto mt-8 sm:mt-14 max-w-7xl px-4 sm:px-8">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-[0.2em] text-[#FFB400]">
          <span className="h-4 w-1 bg-[#FFB400]" />Ready-Made Dresses
        </h2>
        <Link
          to="/ready-made"
          className="flex items-center gap-1 font-sans text-xs font-semibold text-white/60 transition-colors hover:text-[#FFB400]"
        >
          View All Ready-Made <ChevronRight size={13} />
        </Link>
      </div>

      <div className="relative mt-5 group">
        {/* Left Arrow Button */}
        <button
          type="button"
          onClick={() => handleScroll("left")}
          aria-label="Previous categories"
          className="absolute -left-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#0F0F0F]/80 text-white backdrop-blur-sm border border-white/20 transition-all hover:bg-[#FFB400] hover:text-[#0F0F0F] shadow-lg"
        >
          <ChevronLeft size={18} />
        </button>

        {/* Categories Scroll Track */}
        <div
          ref={scrollRef}
          className="flex gap-4 overflow-x-auto scroll-smooth py-1 px-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {productCategories.map((cat) => {
            const typeLabel = cat.type_label;
            const name = cat.name_display;
            const image = cat.image;

            return (
              <Link
                key={cat.id || name}
                to={resolveCategoryRoute(cat, "/ready-made")}
                className="group/item flex w-36 shrink-0 flex-col sm:w-44"
              >
                <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#1A1A1A] shadow-sm">
                  <span
                    className={`absolute left-2 top-2 z-10 rounded-md px-2 py-0.5 font-sans text-[9px] font-bold uppercase tracking-wider shadow-sm ${typeLabel === "Ready-Made"
                        ? "bg-purple-600 text-white"
                        : "bg-[#FFB400] text-[#0F0F0F]"
                      }`}
                  >
                    {typeLabel}
                  </span>
                  <img
                    src={image || `https://picsum.photos/seed/${cat.id}/240/240`}
                    alt={name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover/item:scale-105"
                  />
                </div>
                <p
                  className={`mt-2.5 font-sans text-xs font-semibold uppercase tracking-wide line-clamp-1 ${"text-white"}`}
                >
                  {name}
                </p>
                <span className="text-[11px] font-semibold text-[#FFB400] group-hover/item:underline">
                  Shop Now
                </span>
              </Link>
            );
          })}
        </div>

        {/* Right Arrow Button */}
        <button
          type="button"
          onClick={() => handleScroll("right")}
          aria-label="Next categories"
          className="absolute -right-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#0F0F0F]/80 text-white backdrop-blur-sm border border-white/20 transition-all hover:bg-[#FFB400] hover:text-[#0F0F0F] shadow-lg"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </section>
  );
}

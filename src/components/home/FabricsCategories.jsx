import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { resolveCategoryRoute } from "../../utils/routeMapper";

export function FabricCategories({ fabricCategories = [] }) {
  const scrollRef = useRef(null);
  const navigate = useNavigate();

  const handleScroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = direction === "left" ? -240 : 240;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  return (
    <section className="mx-auto mt-8 sm:mt-14 max-w-7xl px-4 sm:px-8">
      <div className="grid gap-6 rounded-2xl border p-6 lg:grid-cols-[260px_1fr] transition-all duration-300 border-white/10 bg-[#151515]">
        <div className="flex flex-col justify-center gap-3">
          <p className="font-sans text-xs font-semibold uppercase tracking-[0.2em] text-[#FFB400]">
            Luxurious Fabrics
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#F9FAFB]">
            Crafted to Perfection
          </h2>
          <p className="font-sans text-sm leading-relaxed text-white/55">
            Discover our exclusive range of premium fabrics in different
            materials, textures and colors.
          </p>
          <button
            type="button"
            onClick={() => navigate("/fabrics")}
            className="mt-2 flex w-fit cursor-pointer items-center gap-2 rounded-xl bg-[#FFB400] px-5 py-3 font-sans text-xs font-semibold text-[#0F0F0F] transition-transform duration-200 hover:scale-105 shadow-md"
          >
            Explore Fabrics <ChevronRight size={14} />
          </button>
        </div>

        {/* Fabrics Scroll Container with Side Overlay Arrows */}
        <div className="relative group/fabrics flex items-center min-w-0">
          <button
            type="button"
            onClick={() => handleScroll("left")}
            aria-label="Previous fabrics"
            className="absolute -left-3 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#0F0F0F]/80 text-white backdrop-blur-sm border border-white/20 transition-all hover:bg-[#FFB400] hover:text-[#0F0F0F] shadow-lg"
          >
            <ChevronLeft size={16} />
          </button>

          <div
            ref={scrollRef}
            className="flex gap-4 overflow-x-auto scroll-smooth py-1 px-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden w-full"
          >
            {fabricCategories.map((cat) => {
              const typeLabel = cat.type_label;
              const name = cat.name_display;
              const image = cat.image;

              return (
                <Link
                  key={cat.id || name}
                  to={resolveCategoryRoute(cat, "/fabrics")}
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

          <button
            type="button"
            onClick={() => handleScroll("right")}
            aria-label="Next fabrics"
            className="absolute -right-3 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#0F0F0F]/80 text-white backdrop-blur-sm border border-white/20 transition-all hover:bg-[#FFB400] hover:text-[#0F0F0F] shadow-lg"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
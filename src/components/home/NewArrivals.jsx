import { useRef } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { ItemCard } from "../common/ItemCard";
import { Link } from "react-router";


export function NewArrivals({ newArrivals = [] }) {
  const scrollRef = useRef(null);
  const handleScroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = direction === "left" ? -250 : 250;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  return (
    <section className="mx-auto mt-8 sm:mt-14 max-w-7xl px-4 sm:px-8">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-[0.2em] text-[#FFB400]">
          <span className="h-4 w-1 bg-[#FFB400]" /> New Arrivals
        </h2>
        <Link
          to="/new-arrivals"
          className="flex items-center gap-1 font-sans text-xs font-semibold transition-colors hover:text-[#FFB400] 
             text-white/60"
        >
          View All New Arrivals <ChevronRight size={13} />
        </Link>
      </div>
      <div className="relative group/slider mt-5 flex items-center min-w-0">
        <button
          type="button"
          onClick={() => handleScroll("left")}
          aria-label="Previous products"
          className="absolute -left-3 top-[40%] z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#0F0F0F]/80 text-white backdrop-blur-sm border border-white/20 transition-all hover:bg-[#FFB400] hover:text-[#0F0F0F] shadow-lg"
        >
          <ChevronLeft size={16} />
        </button>
        <div
          ref={scrollRef}
          className="flex gap-4 overflow-x-auto scroll-smooth py-1 px-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden w-full snap-x snap-mandatory"
        >
          {newArrivals?.map((item, index) => (
            <div
              key={item.id ?? `new-arrival-${index}`}
              className="w-[160px] sm:w-[220px] shrink-0 snap-start"
            >
              <ItemCard item={item} />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => handleScroll("right")}
          aria-label="Next products"
          className="absolute -right-3 top-[40%] z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#0F0F0F]/80 text-white backdrop-blur-sm border border-white/20 transition-all hover:bg-[#FFB400] hover:text-[#0F0F0F] shadow-lg"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </section>
  );
}

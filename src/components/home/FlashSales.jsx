import { useRef } from "react";
import { useNavigate } from "react-router";
import { ItemCard } from "../common/ItemCard";
import { ChevronRight, ChevronLeft, Zap } from "lucide-react";
import { useCountdown } from "../../utils/countDown";
import { CountdownBlock } from "./CountDownBlock";

export function FlashSales({ featuredProducts }) {
  const { days, hours, minutes, seconds } = useCountdown(
    2 * 86400 + 14 * 3600 + 45 * 60 + 30,
  );
  const navigate = useNavigate();

  const flashSalesItems = featuredProducts;

  const scrollRef = useRef(null);
  const handleScroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = direction === "left" ? -250 : 250;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  return (
    <section className="mx-auto mt-8 sm:mt-14 max-w-7xl px-4 sm:px-8">
      <div
        className={`rounded-2xl border p-6 transition-all duration-300 ${"border-white/10 bg-[#151515]"}`}
      >
        {/* Top Header Strip with Countdown */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5 border-white/10">
          <div>
            <span className="font-sans text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#FFB400] flex items-center gap-1.5">
              <Zap size={14} className="text-[#FFB400] fill-[#FFB400]" />{" "}
              Limited Offer Deals
            </span>
            <h2
              className={`font-display text-2xl sm:text-3xl font-semibold mt-1 ${"text-white"}`}
            >
              Flash Sale Offers
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className={`flex items-center gap-2 sm:gap-3 rounded-full border px-4 py-2 sm:px-6 sm:py-2.5 shadow-inner ${"border-[#FFB400]/20 bg-[#FFB400]/5"}`}
            >
              <CountdownBlock value={days} label="Days" />
              <span className="text-[#FFB400]/40 font-bold mb-1">:</span>
              <CountdownBlock value={hours} label="Hrs" />
              <span className="text-[#FFB400]/40 font-bold mb-1">:</span>
              <CountdownBlock value={minutes} label="Mins" />
              <span className="text-[#FFB400]/40 font-bold mb-1">:</span>
              <CountdownBlock value={seconds} label="Secs" />
            </div>

            <button
              type="button"
              onClick={() => navigate("/products?sale=true")}
              className="hidden sm:flex items-center gap-1.5 rounded-xl border border-[#FFB400] px-4 py-2.5 font-sans text-xs font-semibold text-[#FFB400] transition-colors duration-200 hover:bg-[#FFB400] hover:text-[#0F0F0F]"
            >
              View All Deals <ChevronRight size={14} />
            </button>
          </div>
        </div>

        {/* Wide Full-Width Product Grid */}
        <div className="relative group/slider mt-6 flex items-center min-w-0">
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
            {flashSalesItems.map((item) => (
              <div
                key={item.id}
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
      </div>
    </section>
  );
}

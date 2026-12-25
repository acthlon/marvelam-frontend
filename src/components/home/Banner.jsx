import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { resolveSpaRoute } from "../../utils/routeMapper";


const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1200&q=80";

export function Banner({ banners = [] }) {
  const navigate = useNavigate();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const bannerCount = banners?.length || 0;

  // Auto-advance every 5 seconds (pauses when user hovers)
  useEffect(() => {
    if (isPaused || bannerCount <= 1) return;

    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % bannerCount);
    }, 5000);

    return () => clearInterval(timer);
  }, [isPaused, bannerCount]);

  if (bannerCount === 0) {
    return null;
  }

  const safeSlide = currentSlide % bannerCount;

  const handleNext = () => {
    setCurrentSlide((prev) => (prev + 1) % bannerCount);
  };

  const handlePrev = () => {
    setCurrentSlide((prev) => (prev - 1 + bannerCount) % bannerCount);
  };

  // ============================================================================
  // SECTION 1: Banner CTA Navigation
  // ============================================================================
  // What this does: Maps backend CTA URLs to React Router routes before navigating.
  // In simple English: Translates backend API addresses into internal storefront
  // pages so clicking a banner button stays inside the app without hitting 404.
  const handleNavigation = (path) => {
    const target = resolveSpaRoute(path);
    if (!target) return;

    if (target.startsWith("http://") || target.startsWith("https://")) {
      window.location.href = target;
      return;
    }

    navigate(target);
  };

  const currentBanner = banners[safeSlide] || banners[0];

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-8 py-4 sm:py-6">
      <div
        className="relative flex-1 overflow-hidden rounded-2xl bg-[#1A1A1A] shadow-xl group"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Background Images with Crossfade */}
        {banners.map((b, idx) => (
          <div
            key={b.id || idx}
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              idx === safeSlide ? "opacity-100 z-0" : "opacity-0 -z-10"
            }`}
          >
            <img
              src={b.image || FALLBACK_IMAGE}
              alt={b.titlePrefix || "Banner Image"}
              className="h-[220px] w-full object-cover sm:h-[460px]"
            />
            {/* Dark Overlay for Text Readability */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0F0F0F] via-[#0F0F0F]/80 to-transparent" />
          </div>
        ))}

        {/* Slide Content */}
        <div className="relative z-10 flex min-h-[220px] sm:min-h-[460px] max-w-lg md:max-w-2xl lg:max-w-3xl flex-col justify-center gap-1.5 sm:gap-3.5 py-4 px-5 sm:py-10 sm:pl-16 sm:pr-10">
          {/* Tag badge */}
          {currentBanner.tag && (
            <span className="inline-flex items-center w-fit rounded-full border border-[#FFB400]/40 bg-[#FFB400]/15 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[9px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#FFB400]">
              {currentBanner.tag}
            </span>
          )}

          {/* Title */}
          <h1 className="font-cormorant flex flex-col text-xl sm:text-4xl md:text-5xl font-bold leading-tight text-[#F9FAFB] transition-all duration-300">
            <span>{currentBanner.titlePrefix}</span>
            {currentBanner.titleHighlight && (
              <span className="text-[#FFB400]">
                {currentBanner.titleHighlight}
              </span>
            )}
          </h1>

          {/* Subtitle */}
          {currentBanner.subtitle && (
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-white/80">
              {currentBanner.subtitle}
            </p>
          )}

          {/* Description */}
          {currentBanner.description && (
            <p className="hidden sm:block max-w-xl text-xs sm:text-sm leading-relaxed text-white/70 line-clamp-2 sm:line-clamp-3">
              {currentBanner.description}
            </p>
          )}

          {/* CTA Buttons */}
          <div className="mt-2 sm:mt-3 flex flex-wrap gap-2.5 sm:gap-3">
            {currentBanner.primaryCta && (
              <button
                type="button"
                onClick={() => handleNavigation(currentBanner.primaryPath)}
                className="rounded-lg sm:rounded-xl bg-[#FFB400] px-4 py-2 sm:px-6 sm:py-3 text-xs sm:text-sm font-semibold text-[#0F0F0F] transition-transform duration-200 hover:scale-105 shadow-md shadow-[#FFB400]/20"
              >
                {currentBanner.primaryCta}
              </button>
            )}

            {currentBanner.secondaryCta && (
              <button
                type="button"
                onClick={() => handleNavigation(currentBanner.secondaryPath)}
                className="rounded-lg sm:rounded-xl border border-white/30 px-4 py-2 sm:px-6 sm:py-3 text-xs sm:text-sm font-semibold text-white backdrop-blur-sm transition-colors duration-200 hover:border-[#FFB400] hover:text-[#FFB400]"
              >
                {currentBanner.secondaryCta}
              </button>
            )}
          </div>
        </div>

        {/* Navigation Arrow Controls (Only show if more than 1 banner) */}
        {banners.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous slide"
              onClick={handlePrev}
              className="absolute left-3 top-1/2 z-20 flex h-8 w-8 sm:h-10 sm:w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#0F0F0F]/60 text-white backdrop-blur-sm transition-all hover:bg-[#FFB400] hover:text-[#0F0F0F] shadow-md"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={handleNext}
              className="absolute right-3 top-1/2 z-20 flex h-8 w-8 sm:h-10 sm:w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#0F0F0F]/60 text-white backdrop-blur-sm transition-all hover:bg-[#FFB400] hover:text-[#0F0F0F] shadow-md"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        {/* Pagination Slide Dots */}
        {banners.length > 1 && (
          <div className="absolute bottom-3 sm:bottom-4 right-5 sm:right-6 z-20 flex items-center gap-1.5 sm:gap-2">
            {banners.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentSlide(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-1.5 sm:h-2 rounded-full transition-all duration-300 ${
                  idx === safeSlide
                    ? "w-5 sm:w-6 bg-[#FFB400]"
                    : "w-1.5 sm:w-2 bg-white/40 hover:bg-white/70"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
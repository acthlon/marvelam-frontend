import { Star, CheckCircle2, User } from "lucide-react";

export function Reviews({ reviews = [] }) {
  if (!reviews || reviews.length === 0) {
    return null;
  }

  // Duplicate list to create a seamless infinite loop with zero jump
  const marqueeReviews =
    reviews.length < 5
      ? [...reviews, ...reviews, ...reviews, ...reviews]
      : [...reviews, ...reviews];

  return (
    <section className="mx-auto mt-14 sm:mt-24 max-w-7xl px-4 sm:px-8">
      {/* Section Header */}
      <div className="flex items-end justify-between mb-8 sm:mb-12">
        <div>
          <span className="inline-flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-[0.2em] text-[#FFB400]">
            <span className="h-4 w-1 bg-[#FFB400]" /> Client Testimonials
          </span>
          <h2 className="font-cormorant text-2xl sm:text-4xl font-bold text-white mt-1">
            What Our Clients Say
          </h2>
        </div>
      </div>

      {/* Marquee Wrapper with Luxury Side Gradient Fades */}
      <div className="relative overflow-hidden py-4">
        {/* Left & Right Edge Fade Overlays */}
        <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-12 sm:w-24 bg-gradient-to-r from-[#0F0F0F] to-transparent" />
        <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-12 sm:w-24 bg-gradient-to-l from-[#0F0F0F] to-transparent" />

        {/* Continuous Motion Track */}
        <div className="marquee-track flex gap-4 sm:gap-6 w-max py-2">
          {marqueeReviews.map((rev, index) => (
            <div
              key={`${rev.id}-${index}`}
              className="flex w-72 sm:w-88 shrink-0 flex-col justify-between rounded-2xl border border-white/10 bg-[#141414] p-5 sm:p-6 shadow-xl transition-all duration-300 hover:border-[#FFB400]/50 hover:-translate-y-1 select-none"
            >
              <div>
                {/* Star Rating & Rating Display */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1 text-[#FFB400]">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={15}
                        className={
                          i < (rev.rating || 5)
                            ? "fill-[#FFB400] text-[#FFB400]"
                            : "text-white/20"
                        }
                      />
                    ))}
                  </div>

                  {rev.rating_display && (
                    <span className="rounded-full bg-[#FFB400]/10 border border-[#FFB400]/30 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FFB400]">
                      {rev.rating_display}
                    </span>
                  )}
                </div>

                {/* Review Comment */}
                <p className="font-sans text-xs sm:text-sm leading-relaxed text-white/90 line-clamp-4 italic">
                  "{rev.comment}"
                </p>
              </div>

              {/* Reviewer Meta */}
              <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  {rev.profile_image ? (
                    <img
                      src={rev.profile_image}
                      alt={rev.username}
                      className="h-9 w-9 rounded-full object-cover border border-[#FFB400]/40"
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#242424] text-[#FFB400] border border-white/10">
                      <User size={16} />
                    </div>
                  )}

                  <div>
                    <h4 className="font-sans text-xs font-semibold text-white">
                      {rev.username || "Anonymous Customer"}
                    </h4>
                    {rev.date_created && (
                      <p className="text-[10px] text-white/40">
                        {rev.date_created}
                      </p>
                    )}
                  </div>
                </div>

                {/* Verified Purchase Badge */}
                {rev.purchase_verified && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400">
                    <CheckCircle2 size={12} />
                    Verified
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Embedded Smooth Marquee CSS */}
      <style>{`
        @keyframes smoothScroll {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }

        .marquee-track {
          animation: smoothScroll 35s linear infinite;
        }

        /* Pauses the movement when user hovers */
        .marquee-track:hover {
          animation-play-state: paused;
        }
      `}</style>
    </section>
  );
}

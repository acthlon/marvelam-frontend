import { useState } from "react";
import { RatingStars } from "../../utils/RatingStar";
import {

  Camera,
  Star
} from "lucide-react";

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



export default function ReviewsTab({ reviewsData }) {
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);

  const reviewsList = reviewsData?.items?.review || [];
  const reviewCount = reviewsData?.review_count || 0;
  const averageRating = reviewsData?.average_rating || 0;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-10">
      {/* Write a review */}
      <div
        className={`rounded-xl border p-5 sm:p-6 ${"border-white/10 bg-[#151515]"}`}
      >
        <h4 className="font-sans text-sm font-semibold uppercase tracking-wide text-[#FFB400]">
          Your Review
        </h4>
        <div className="mt-4 flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFB400]/15 text-[#FFB400]">
            {/* <User size={16} /> */}
          </span>

          <div
            className="flex items-center gap-1"
            role="radiogroup"
            aria-label="Your rating"
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={i + 1 === reviewRating}
                onClick={() => setReviewRating(i + 1)}
                aria-label={`Rate ${i + 1} star${i ? "s" : ""}`}
                className={`flex h-9 w-9 items-center justify-center rounded-md hover:bg-white/5 ${focusRing}`}
              >
                {/* Render a single <Star>, NOT the composite <RatingStars /> */}
                <Star
                  size={20}
                  className={
                    i < reviewRating
                      ? "fill-[#FFB400] text-[#FFB400]"
                      : "fill-transparent text-white/25 hover:text-white/40"
                  }
                />
              </button>
            ))}
          </div>
        </div>
        <label htmlFor="review-text" className="sr-only">
          Your review
        </label>
        <textarea
          id="review-text"
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          rows={3}
          placeholder="Share your experience about this product..."
          className={`mt-4 w-full resize-none rounded-md border p-3 font-sans text-base focus:border-[#FFB400] focus:outline-none sm:text-sm ${t.field}`}
        />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            className={`flex items-center gap-1.5 rounded-md border px-3 py-2.5 font-sans text-xs hover:border-[#FFB400] hover:text-[#FFB400] ${focusRing} ${"border-white/15 text-white/60"}`}
          >
            <Camera size={14} /> Add Photos
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className={`px-1 py-2 font-sans text-xs ${t.muted} hover:opacity-80 ${focusRing}`}
            >
              Cancel
            </button>
            <button
              type="button"
              className={`rounded-md bg-[#FFB400] px-4 py-2.5 font-sans text-xs font-semibold text-[#0F0F0F] transition-all duration-200 hover:scale-105 ${focusRing}`}
            >
              Submit Review
            </button>
          </div>
        </div>
      </div>

      {/* Reviews list */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <p className={`font-sans text-sm ${t.body}`}>
              {reviewCount} Reviews
            </p>
            <RatingStars rating={averageRating} />
            <span className={`font-sans text-sm font-bold ${t.strong}`}>
              ({averageRating})
            </span>
          </div>
          {/* <select
            aria-label="Sort reviews"
            className={`rounded-md border px-3 py-2 font-sans text-base focus:border-[#FFB400] focus:outline-none sm:py-1.5 sm:text-xs ${t.field}`}
          >
            <option>Most Recent</option>
            <option>Highest Rated</option>
            <option>Lowest Rated</option>
          </select> */}
        </div>

        {reviewsList.length === 0 ? (
          <p className={`mt-6 font-sans text-sm italic ${t.muted}`}>
            No customer reviews yet. Be the first to review!
          </p>
        ) : (
          <ul className={`mt-4 divide-y ${t.divide}`}>
            {reviewsList.map((r) => (
              <li key={r.id} className="py-5">
                <article>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {r.profile_image ? (
                        <img
                          src={r.profile_image}
                          alt={r.username}
                          className="h-9 w-9 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFB400]/15 font-sans text-sm font-semibold text-[#FFB400]">
                          {r.username?.[0]?.toUpperCase() || "?"}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p
                            className={`font-sans text-sm font-medium ${t.strong}`}
                          >
                            {r.username}
                          </p>
                          {r.purchase_verified && (
                            <span className="rounded-md border border-[#FFB400]/40 bg-[#FFB400]/10 px-1.5 py-0.5 font-sans text-[9px] font-semibold uppercase text-[#FFB400]">
                              Verified Buyer
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <RatingStars rating={r.rating} size={12} />
                          <span className="font-sans text-[11px] text-[#FFB400]">
                            {r.rating_display}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 font-sans text-[11px] ${t.faint}`}
                    >
                      {r.date_created}
                    </span>
                  </div>

                  <p
                    className={`mt-3 font-sans text-sm leading-relaxed ${t.body}`}
                  >
                    {r.comment}
                  </p>

                  <div
                    className={`mt-3 flex items-center gap-5 font-sans text-[11px] ${t.muted}`}
                  >
                    {/* <span>Was this helpful?</span> */}
                    {/* <button
                      type="button"
                      className={`flex items-center gap-1 py-1 hover:text-[#FFB400] ${focusRing}`}
                    >
                      <ThumbsUp size={12} /> 0
                    </button>
                    <button
                      type="button"
                      className={`flex items-center gap-1 py-1 hover:text-[#FFB400] ${focusRing}`}
                    >
                      <MessageCircle size={12} /> 0
                    </button> */}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

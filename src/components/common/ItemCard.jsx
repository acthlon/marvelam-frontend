import { useState, useEffect } from "react";
import { formatNaira } from "../../utils/formatNaira";
import { RatingStars } from "../../utils/RatingStar";

export function ItemCard({ item, badge }) {
  const originalPrice = Number(item.price);
  const discountedPrice = Number(item.discounted_price);
  const discountPercent = Math.round(item.percent_discount);
  const itemId = item.id;

  const fallbackImage = `https://picsum.photos/seed/${item.id || item.seed || "marvelam"}/300/380`;
  const [imgSrc, setImgSrc] = useState(item.pry_image || fallbackImage);

  useEffect(() => {
    setImgSrc(item.pry_image || fallbackImage);
  }, [item.pry_image, fallbackImage]);

  const rating = Number(item.avg_rating || "");
  const reviewCount = Number(item.review_count || item.reviews) || 0;

  return (
    <article
      className={`group flex shrink-0 flex-col overflow-hidden rounded-2xl border cursor-pointer transition-all duration-300 ${"border-white/10 bg-[#151515] hover:border-[#FFB400]/50 hover:shadow-lg"}`}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#1A1A1A]">
        {badge ? (
          <span className="absolute left-2.5 top-2.5 z-10 rounded-md bg-[#FFB400] px-2 py-0.5 font-sans text-[10px] font-bold text-[#0F0F0F] shadow uppercase tracking-wide">
            {badge}
          </span>
        ) : discountPercent > 0 ? (
          <span className="absolute left-2.5 top-2.5 z-10 rounded-md bg-red-600 px-2 py-0.5 font-sans text-[10px] font-bold text-white shadow">
            -{discountPercent}%
          </span>
        ) : null}
        <img
          src={imgSrc}
          alt={item.name}
          loading="lazy"
          onError={() => setImgSrc(fallbackImage)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="p-3.5 flex flex-col justify-between flex-1">
        <div>
          <h3
            className={`font-sans text-xs font-medium leading-snug line-clamp-1 transition-colors group-hover:text-[#FFB400] ${"text-white/90"}`}
          >
            {item.name}
          </h3>
          <div className="mt-1.5 flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-2">
            <span className="font-sans text-sm font-bold text-[#FFB400]">
              {formatNaira(discountedPrice)}
            </span>
            {originalPrice > discountedPrice && (
              <span className="font-sans text-[11px] line-through text-white/35">
                {formatNaira(originalPrice)}
              </span>
            )}
          </div>
          <div className="mt-2.5 flex items-center gap-1 border-t border-white/10 pt-2">
            <RatingStars rating={rating} />
            <span className="font-sans text-[10px] text-white/40">
              ({reviewCount})
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

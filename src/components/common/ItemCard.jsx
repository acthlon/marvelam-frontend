import { useState } from "react";
import formatNaira from "../../utils/formatNaira";
import { RatingStars } from "../../utils/RatingStar";
import { Heart } from "lucide-react";
import { useNavigate } from "react-router";


const TYPE_BADGE_MAP = Object.freeze({
  products: {
    label: "Ready-Made",
    className: "bg-purple-600/90 text-white",
  },
  materials: {
    label: "Fabric",
    className: "bg-[#FFB400] text-[#0F0F0F]",
  },
});

export function ItemCard({ item, view, showTypeBadge = false }) {
  const originalPrice = Number(item.price);
  const discountedPrice = Number(item.discounted_price);
  const discountPercent = Math.round(item.percent_discount);
  const itemId = item.id;
  const navigate = useNavigate();
  const typeBadge = showTypeBadge ? TYPE_BADGE_MAP[item.model_type] || null : null;

  const fallbackImage = `https://picsum.photos/seed/${itemId}/300/380`;
  const primaryImage = item.pry_image || fallbackImage;
  const [failedSrc, setFailedSrc] = useState(null);
  const [wishlisted, setWishlisted] = useState(false);
  const imgSrc = failedSrc === primaryImage ? fallbackImage : primaryImage;

  const rating = Number(item.avg_rating || "");
  const reviewCount = Number(item.review_count || item.reviews) || 0;

  const hasDiscount = Boolean(
    discountedPrice && discountedPrice > 0 && discountedPrice < originalPrice,
  );

  // Detect department reliably across pure /materials/, /products/, and mixed /new-arrivals/ payloads
  const isReadyMade =
    item?.model_type === "products" ||
    String(item?.item_detail_url || "").includes("/products/");

  const handleCardClick = () => {
    const navigateUrl = isReadyMade
      ? `/ready-made/${item.slug}/${item.id}`
      : `/fabrics/${item.slug}/${item.id}`;
    navigate(navigateUrl, {
      state: {
        itemDetailUrl: item.item_detail_url,
      },
    });
  };

  // Stop DOM event bubbling so Wishlist clicks never trigger <article onClick>
  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setWishlisted((prev) => !prev);
  };

  // Horizontal List View Layout
  if (view === "list") {
    return (
      <article
        onClick={handleCardClick}
        className="group flex cursor-pointer flex-col gap-4 rounded-xl border border-white/10 bg-[#151515] p-4 transition-all duration-200 hover:border-[#FFB400]/40 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-4">
          {/* Thumbnail */}
          <div className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-lg bg-[#1A1A1A] sm:w-32">
            {hasDiscount && (
              <span className="absolute left-2 top-2 z-10 rounded bg-red-600 px-1.5 py-0.5 font-sans text-[9px] font-bold text-white shadow-sm">
                -{discountPercent}%
              </span>
            )}
            {item.is_new_arrival && (
              <span
                className={`absolute ${hasDiscount ? "left-12" : "left-2"} top-2 z-10 rounded bg-[#FFB400] px-1.5 py-0.5 font-sans text-[9px] font-semibold text-[#0F0F0F]`}
              >
                NEW
              </span>
            )}
            <img
              src={imgSrc}
              alt={item.name}
              onError={() => setFailedSrc(primaryImage)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>

          {/* Product Info */}
          <div>
            {typeBadge && (
              <span
                className={`mb-1.5 inline-block rounded-md px-2 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wide ${typeBadge.className}`}
              >
                {typeBadge.label}
              </span>
            )}
            <h3 className="font-display text-base font-medium text-[#F9FAFB] transition-colors group-hover:text-[#FFB400]">
              {item.name}
            </h3>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-sans text-sm font-bold text-[#FFB400]">
                {formatNaira(discountedPrice)}
              </span>
              {hasDiscount && (
                <span className="font-sans text-xs text-white/40 line-through">
                  {formatNaira(originalPrice)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 border-white/10 pt-2">
              <RatingStars rating={rating} />
              <span className="font-sans text-[11.5px] text-white/70">
                ({reviewCount})
              </span>
            </div>

            {item.quality_category && (
              <span className="mt-2 inline-block rounded bg-white/5 px-2 py-0.5 font-sans text-[11px] text-white/60">
                Quality: {item.quality_category}
              </span>
            )}
          </div>
        </div>

        {/* Wishlist Action */}
        <div className="flex items-center sm:items-end">
          <button
            type="button"
            onClick={handleWishlistClick}
            aria-pressed={wishlisted}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 font-sans text-xs text-white/70 transition-colors hover:border-[#FFB400] hover:text-[#FFB400]"
          >
            <Heart
              size={15}
              className={wishlisted ? "fill-[#FFB400] text-[#FFB400]" : ""}
            />{" "}
            {wishlisted ? "Saved" : "Wishlist"}
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      onClick={handleCardClick}
      className="group flex cursor-pointer flex-col"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#1A1A1A]">
        {hasDiscount && (
          <span className="absolute left-3 top-3 z-10 rounded-md bg-red-600 px-2 py-0.5 font-sans text-[10px] font-bold text-white shadow-sm">
            -{discountPercent}%
          </span>
        )}
        {item.is_new_arrival && (
          <span
            className={`absolute ${hasDiscount ? "left-16" : "left-3"} top-3 z-10 rounded-md bg-[#FFB400] px-2 py-1 font-sans text-[10px] font-semibold uppercase tracking-wide text-[#0F0F0F]`}
          >
            New
          </span>
        )}
        {typeBadge && (
          <span
            className={`absolute bottom-3 left-3 z-10 rounded-md px-2 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wide shadow-sm backdrop-blur-sm ${typeBadge.className}`}
          >
            {typeBadge.label}
          </span>
        )}

        <img
          src={imgSrc}
          alt={item.name}
          loading="lazy"
          onError={() => setFailedSrc(primaryImage)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <button
          type="button"
          onClick={handleWishlistClick}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wishlisted}
          className="absolute bottom-3 right-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#0F0F0F]/70 text-white backdrop-blur-sm transition-colors duration-200 hover:bg-[#FFB400] hover:text-[#0F0F0F]"
        >
          <Heart
            size={16}
            className={wishlisted ? "fill-[#FFB400] text-[#FFB400]" : ""}
          />
        </button>
      </div>

      <h3 className="mt-3 font-display text-[17px] leading-snug text-[#F9FAFB] transition-colors group-hover:text-[#FFB400]">
        {item.name}
      </h3>
      <div className="mt-0.5 flex items-baseline gap-2">
        <span className="font-sans text-sm font-bold text-[#FFB400]">
          {formatNaira(discountedPrice)}
        </span>
        {hasDiscount && (
          <span className="font-sans text-xs text-white/40 line-through">
            {formatNaira(originalPrice)}
          </span>
        )}
      </div>
      <div className="mb-5 flex items-center gap-1 border-white/10 pt-1">
        <RatingStars rating={rating} />
        <span className="font-sans text-[11.5px] text-white/70">
          ({reviewCount})
        </span>
      </div>
    </article>
  );
}

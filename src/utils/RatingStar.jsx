import { Star } from "lucide-react";

export function RatingStars({ rating, size = 11 }) {
  const score = Math.round(Number(rating));
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={size}
          className={
            (i < score || 0)
              ? "fill-[#FFB400] text-[#FFB400]"
              : "fill-transparent text-white/25"
          }
        />
      ))}
    </div>
  );
}

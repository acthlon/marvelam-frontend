import { useState, useEffect, useRef } from "react";
import {

  ChevronRight,
  ChevronLeft,
  Play,
  ZoomIn,

} from "lucide-react";
import {theme,focusRing,hideScrollbar} from "../../utils/theme"




const formatImageUrl = (url) => {
  if (!url) return "";
  if (typeof url !== "string") return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/")) return `https://marvelam.onrender.com${url}`;
  return `https://marvelam.onrender.com/${url}`;
};




export default function Gallery({
  images,
  videos,
  productName,
  isNewArrival,
  percentDiscount,
}) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState({ on: false, x: 0, y: 0 });
  const touchStartX = useRef(null);
  const total = images.length + videos.length;
  const activeVideo = videos[active - images.length];

  useEffect(() => {
    setActive(0);
  }, [images]);

  const go = (step) => setActive((a) => (a + step + total) % total);

  const handlePointerMove = (e) => {
    if (e.pointerType !== "mouse" || active >= images.length) return;
    const { left, top, width, height } =
      e.currentTarget.getBoundingClientRect();
    setZoom({
      on: true,
      x: ((e.clientX - left) / width) * 100,
      y: ((e.clientY - top) / height) * 100,
    });
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current == null || total < 2 || active >= images.length)
      return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  };

  const thumbBase = `relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 transition-colors duration-150 ${theme.well} ${focusRing}`;

  return (
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
      {/* Thumbnails: strip under the image on mobile, column beside it from sm */}
      {total > 0 && (
        <div
          className={`order-2 flex gap-2.5 overflow-x-auto pb-1 sm:order-1 sm:max-h-[36rem] sm:flex-col sm:overflow-y-auto sm:overflow-x-visible sm:pb-0 ${hideScrollbar}`}
        >
          {images.map((imgUrl, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`View image ${i + 1}`}
              aria-pressed={active === i}
              className={`${thumbBase} ${active === i ? "border-[#FFB400]" : theme.thumbIdle}`}
            >
              <img src={imgUrl} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
          {videos.map((vid, i) => (
            <button
              key={`vid-${vid.id}`}
              type="button"
              onClick={() => setActive(images.length + i)}
              aria-label={`View video ${i + 1}`}
              aria-pressed={active === images.length + i}
              className={`${thumbBase} ${active === images.length + i ? "border-[#FFB400]" : theme.thumbIdle}`}
            >
              <Play size={18} className="text-[#FFB400]" />
              <span className={`absolute bottom-1 text-[8px] ${theme.muted}`}>
                Video
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Main image / video */}
      <div
        className={`relative order-1 min-w-0 flex-1 overflow-hidden rounded-xl sm:order-2 ${theme.well} lg:cursor-crosshair`}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setZoom({ on: false, x: 0, y: 0 })}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={handleTouchEnd}
      >
        {isNewArrival && (
          <span className="absolute left-3 top-3 z-10 rounded-md bg-[#FFB400] px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-wide text-[#0F0F0F]">
            New Arrival
          </span>
        )}
        {percentDiscount > 0 && (
          <span className="absolute right-3 top-3 z-10 rounded-md bg-red-600 px-2.5 py-1 font-sans text-[10px] font-bold text-white shadow-md">
            {Math.round(percentDiscount)}% OFF
          </span>
        )}
        {active < images.length ? (
          <img
            src={images[active]}
            alt={productName}
            className="aspect-[3/4] w-full object-cover transition-transform duration-200 ease-out"
            style={{
              transformOrigin: `${zoom.x}% ${zoom.y}%`,
              transform: zoom.on ? "scale(2.5)" : "scale(1)",
            }}
          />
        ) : (
          <video
            src={formatImageUrl(activeVideo?.video)}
            poster={formatImageUrl(activeVideo?.thumbnail)}
            controls
            playsInline
            preload="metadata"
            className="aspect-[3/4] w-full bg-black object-cover"
          />
        )}

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous image"
              className={`absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#0F0F0F]/70 text-white backdrop-blur-sm transition-colors hover:bg-[#FFB400] hover:text-[#0F0F0F] ${focusRing}`}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next image"
              className={`absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#0F0F0F]/70 text-white backdrop-blur-sm transition-colors hover:bg-[#FFB400] hover:text-[#0F0F0F] ${focusRing}`}
            >
              <ChevronRight size={18} />
            </button>
            <span className="absolute bottom-3 right-3 rounded-md bg-[#0F0F0F]/70 px-2.5 py-1 font-sans text-[11px] text-white/80 backdrop-blur-sm">
              {active + 1} / {total}
            </span>
          </>
        )}
        <span className="absolute bottom-3 left-3 hidden items-center gap-1.5 rounded-md bg-[#0F0F0F]/70 px-2.5 py-1 font-sans text-[11px] text-white/70 backdrop-blur-sm lg:flex">
          <ZoomIn size={13} /> Hover to zoom
        </span>
      </div>
    </div>
  );
}

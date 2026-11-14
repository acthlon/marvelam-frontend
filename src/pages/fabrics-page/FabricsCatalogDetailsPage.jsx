import { useState, useEffect, useMemo, useRef } from "react";
import {
  Star,
  Heart,
  ShoppingCart,
  Ruler,
  Truck,
  ShieldCheck,
  RotateCcw,
  Headset,
  ChevronRight,
  ChevronLeft,
  Check,
  Scissors,
  Play,
  User,
  ZoomIn,
  Minus,
  Plus,
  Share2,
  ThumbsUp,
  MessageCircle,
  Camera,
} from "lucide-react";

/* ─────────────────────────── Inlined Utility Helpers ─────────────────────────── */

const formatNaira = (amount) => {
  const num = Number(amount) || 0;
  return "₦" + num.toLocaleString("en-NG");
};

const toTitleCase = (str) => {
  if (!str || typeof str !== "string") return "";
  return str.replace(/\b\w/g, (char) => char.toUpperCase());
};

/* ─────────────────────────── Brand Tokens & Mappings ─────────────────────────── */

const COLOR_HEX_MAP = {
  BLK: "#0F0F0F",
  BLACK: "#0F0F0F",
  GLD: "#FFB400",
  GOLD: "#FFB400",
  CHM: "#C9A45C",
  CHAMPAGNE: "#C9A45C",
  EMR: "#1F3D2C",
  EMERALD: "#1F3D2C",
  RED: "#991B1B",
  WHT: "#FFFFFF",
  WHITE: "#FFFFFF",
  BLU: "#1E40AF",
  BLUE: "#1E40AF",
  GRN: "#166534",
  GREEN: "#166534",
  PNK: "#EC4899",
  PINK: "#EC4899",
  SLV: "#C0C0C0",
  SILVER: "#C0C0C0",
  BRN: "#78350F",
  BROWN: "#78350F",
};

const FEATURE_STRIP = [
  {
    icon: Truck,
    title: "Free Delivery",
    copy: "On fabric orders above ₦50,000",
  },
  { icon: RotateCcw, title: "Easy Returns", copy: "Return cut within 7 days" },
  {
    icon: ShieldCheck,
    title: "Authentic Quality",
    copy: "100% Genuine Luxury Silk & Cotton",
  },
  {
    icon: Headset,
    title: "Dedicated Support",
    copy: "24/7 Customer tailoring desk",
  },
];

const TABS = ["Description", "Details", "Fabric & Care", "Shipping & Returns"];

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFB400]";
const hideScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

/* ─────────────────────────── Static Luxury Dark Palette ─────────────────────────── */

const TONE = {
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

/* ─────────────────────────── Self-Contained Mock Data ─────────────────────────── */

const MOCK_FABRIC_DATA = {
  product_info: {
    id: 101,
    name: "Imperial Emerald Damask & Silk Brocade",
    price: 65000,
    discounted_price: 52000,
    percent_discount: 20,
    total_stock: 45,
    quality_category: "Imperial Grade",
    category: "Luxury Brocade",
    is_new_arrival: true,
    average_rating: 4.9,
    review_count: 28,
    description:
      "Handcrafted using heritage jacquard weaving techniques. Features an opulent dual-tone metallic filament warp with royal botanical motifs, engineered to retain structured drape for ceremonial garments, agbadas, and regal evening silhouettes.",
    details:
      "• Width: 60 Inches (152 cm)\n• Composition: 70% Pure Mulberry Silk, 30% Metallic Filament\n• Weight: 280 GSM (Heavyweight, structured)\n• Origin: Artisanal Lyon Mills\n• Minimum Purchase: 2 Yards",
    fabric_care:
      "• Strictly Dry Clean Only\n• Do not bleach or tumble dry\n• Warm iron on reverse side under a damp pressing cloth\n• Store flat in a breathable garment bag away from direct sunlight",
  },
  variant_details: [
    {
      color: "EMERALD",
      color_display: "Imperial Emerald",
      sizes: [
        {
          id: 1,
          size: "2 Yards",
          size_display: "2 Yards (Standard)",
          stock: 12,
          price_adjustment: 0,
          sku: "MAC-FAB-EMR-02",
        },
        {
          id: 2,
          size: "4 Yards",
          size_display: "4 Yards (Complete Set)",
          stock: 15,
          price_adjustment: 48000,
          sku: "MAC-FAB-EMR-04",
        },
        {
          id: 3,
          size: "6 Yards",
          size_display: "6 Yards (Full Regalia)",
          stock: 8,
          price_adjustment: 96000,
          sku: "MAC-FAB-EMR-06",
        },
      ],
      images: [
        {
          is_primary: true,
          display_order: 1,
          image:
            "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80",
        },
        {
          is_primary: false,
          display_order: 2,
          image:
            "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1200&q=80",
        },
        {
          is_primary: false,
          display_order: 3,
          image:
            "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1200&q=80",
        },
      ],
    },
    {
      color: "GOLD",
      color_display: "Royal Metallic Gold",
      sizes: [
        {
          id: 4,
          size: "2 Yards",
          size_display: "2 Yards (Standard)",
          stock: 5,
          price_adjustment: 0,
          sku: "MAC-FAB-GLD-02",
        },
        {
          id: 5,
          size: "4 Yards",
          size_display: "4 Yards (Complete Set)",
          stock: 9,
          price_adjustment: 48000,
          sku: "MAC-FAB-GLD-04",
        },
        {
          id: 6,
          size: "6 Yards",
          size_display: "6 Yards (Full Regalia)",
          stock: 4,
          price_adjustment: 96000,
          sku: "MAC-FAB-GLD-06",
        },
      ],
      images: [
        {
          is_primary: true,
          display_order: 1,
          image:
            "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1200&q=80",
        },
        {
          is_primary: false,
          display_order: 2,
          image:
            "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80",
        },
      ],
    },
    {
      color: "BLK",
      color_display: "Midnight Onyx",
      sizes: [
        {
          id: 7,
          size: "2 Yards",
          size_display: "2 Yards (Standard)",
          stock: 10,
          price_adjustment: 0,
          sku: "MAC-FAB-BLK-02",
        },
        {
          id: 8,
          size: "4 Yards",
          size_display: "4 Yards (Complete Set)",
          stock: 7,
          price_adjustment: 48000,
          sku: "MAC-FAB-BLK-04",
        },
        {
          id: 9,
          size: "6 Yards",
          size_display: "6 Yards (Full Regalia)",
          stock: 3,
          price_adjustment: 96000,
          sku: "MAC-FAB-BLK-06",
        },
      ],
      images: [
        {
          is_primary: true,
          display_order: 1,
          image:
            "https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=1200&q=80",
        },
        {
          is_primary: false,
          display_order: 2,
          image:
            "https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=1200&q=80",
        },
      ],
    },
  ],
  reviews_data: {
    review_count: 28,
    average_rating: 4.9,
    items: {
      review: [
        {
          id: 1,
          username: "Folashade Alade",
          rating: 5,
          rating_display: "Exceptional Weight & Shimmer",
          date_created: "3 days ago",
          purchase_verified: true,
          comment:
            "The metallic threading on this brocade doesn't fray or scratch at all. My fashion designer was blown away by how structured the pleating held for my sister's wedding.",
        },
        {
          id: 2,
          username: "Emeka Okonkwo",
          rating: 5,
          rating_display: "Pure High-Society Fabric",
          date_created: "1 week ago",
          purchase_verified: true,
          comment:
            "Purchased 6 yards for a custom traditional agbada. The emerald color under sunlight has an unbelievable royal sheen. Delivered in Lagos in 24 hours.",
        },
      ],
    },
  },
  similar_products: [
    {
      id: 201,
      name: "Venetian Gold Guipure Cord Lace",
      price: 75000,
      discounted_price: 68000,
      avg_rating: 4.8,
      review_count: 19,
      pry_image:
        "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=600&q=80",
    },
    {
      id: 202,
      name: "Burgundy Velvet Embroidered Organza",
      price: 45000,
      discounted_price: 45000,
      avg_rating: 5.0,
      review_count: 14,
      pry_image:
        "https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=600&q=80",
    },
    {
      id: 203,
      name: "Swiss Voile Cotton Jacquard",
      price: 38000,
      discounted_price: 32000,
      avg_rating: 4.7,
      review_count: 31,
      pry_image:
        "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=600&q=80",
    },
    {
      id: 204,
      name: "Champagne Metallic Silk Lurex",
      price: 85000,
      discounted_price: 79000,
      avg_rating: 4.9,
      review_count: 9,
      pry_image:
        "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=600&q=80",
    },
  ],
};

/* ───────────────────────────────── Stars ───────────────────────────────── */

function Stars({ rating, size = 13 }) {
  const value = Math.round(Number(rating) || 0);
  return (
    <div
      className="flex items-center gap-0.5"
      role="img"
      aria-label={`Rated ${value} out of 5`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={size}
          className={
            i < value
              ? "fill-[#FFB400] text-[#FFB400]"
              : "fill-transparent text-white/25"
          }
        />
      ))}
    </div>
  );
}

/* ───────────────────────────────── Gallery ───────────────────────────────── */

function Gallery({ images = [], productName, isNewArrival, percentDiscount }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState({ on: false, x: 0, y: 0 });
  const touchStartX = useRef(null);
  const total = images.length;

  useEffect(() => {
    setActive(0);
  }, [images]);

  const go = (step) => {
    if (total === 0) return;
    setActive((a) => (a + step + total) % total);
  };

  const handlePointerMove = (e) => {
    if (e.pointerType !== "mouse" || total === 0) return;
    const { left, top, width, height } =
      e.currentTarget.getBoundingClientRect();
    setZoom({
      on: true,
      x: ((e.clientX - left) / width) * 100,
      y: ((e.clientY - top) / height) * 100,
    });
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current == null || total < 2) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  };

  const thumbBase = `relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 transition-colors duration-150 ${TONE.well} ${focusRing}`;

  return (
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
      {/* Mobile swipeable strip / Desktop side column */}
      {total > 1 && (
        <div
          className={`order-2 flex gap-2.5 overflow-x-auto pb-1 sm:order-1 sm:max-h-[36rem] sm:flex-col sm:overflow-y-auto sm:overflow-x-visible sm:pb-0 ${hideScrollbar}`}
        >
          {images.map((imgUrl, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`View fabric angle ${i + 1}`}
              aria-pressed={active === i}
              className={`${thumbBase} ${active === i ? "border-[#FFB400]" : TONE.thumbIdle}`}
            >
              <img src={imgUrl} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Main Display Stage */}
      <div
        className={`relative order-1 min-w-0 flex-1 overflow-hidden rounded-xl sm:order-2 ${TONE.well} lg:cursor-crosshair`}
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

        {total > 0 && (
          <img
            src={images[active] || images[0]}
            alt={productName}
            className="aspect-[3/4] w-full object-cover transition-transform duration-200 ease-out"
            style={{
              transformOrigin: `${zoom.x}% ${zoom.y}%`,
              transform: zoom.on ? "scale(2.5)" : "scale(1)",
            }}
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
          <ZoomIn size={13} /> Hover to zoom fabric texture
        </span>
      </div>
    </div>
  );
}

/* ─────────────────────────── Info Panel & Controls ─────────────────────────── */

function ProductInfoPanel({
  productInfo,
  variantDetails,
  selectedColor,
  onColorChange,
}) {
  const [selectedSize, setSelectedSize] = useState(null);
  const [qty, setQty] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);
  const [added, setAdded] = useState(false);
  const [isCustomCut, setIsCustomCut] = useState(false);
  const [customYards, setCustomYards] = useState("");

  const availableColors = useMemo(() => {
    return variantDetails.map((v) => ({
      color: v.color,
      color_display: v.color_display || v.color,
    }));
  }, [variantDetails]);

  const currentColorGroup = useMemo(() => {
    return (
      variantDetails.find((v) => v.color === selectedColor) || variantDetails[0]
    );
  }, [variantDetails, selectedColor]);

  const sizesForColor = useMemo(() => {
    return currentColorGroup?.sizes || [];
  }, [currentColorGroup]);

  // Set default yardage variant
  useEffect(() => {
    if (sizesForColor.length > 0 && !selectedSize && !isCustomCut) {
      setSelectedSize(sizesForColor[0].size);
    }
  }, [sizesForColor, selectedSize, isCustomCut]);

  const selectedSizeObj = useMemo(() => {
    if (!selectedSize || isCustomCut) return null;
    return sizesForColor.find((s) => s.size === selectedSize);
  }, [sizesForColor, selectedSize, isCustomCut]);

  const basePrice = Number(productInfo.price) || 0;
  const discountedPrice = Number(productInfo.discounted_price) || basePrice;
  const priceAdjustment = selectedSizeObj
    ? Number(selectedSizeObj.price_adjustment) || 0
    : 0;
  const finalPrice = discountedPrice + priceAdjustment;
  const hasDiscount = Number(productInfo.percent_discount) > 0;

  const currentSku =
    selectedSizeObj?.sku ||
    currentColorGroup?.sizes?.[0]?.sku ||
    "MAC-FAB-MAIN";
  const currentStock = selectedSizeObj
    ? Number(selectedSizeObj.stock) || 0
    : productInfo.total_stock;
  const inStock = currentStock > 0;

  const handleColorClick = (colorCode) => {
    onColorChange(colorCode);
    setSelectedSize(null);
  };

  const handleSizeSelect = (sizeCode) => {
    if (sizeCode === "CUSTOM") {
      setIsCustomCut(true);
      setSelectedSize(null);
    } else {
      setIsCustomCut(false);
      setSelectedSize(sizeCode);
    }
  };

  const handleAddToCart = () => {
    setAdded(true);
    setTimeout(() => setAdded(false), 2200);
  };

  const labelClass = `font-sans text-xs font-semibold uppercase tracking-wide ${TONE.body}`;

  return (
    <div className="lg:sticky lg:top-36 lg:self-start">
      {/* Badges */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md border border-[#FFB400]/40 bg-[#FFB400]/10 px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-wide text-[#FFB400]">
          {toTitleCase(productInfo.quality_category)}
        </span>
        {productInfo.is_new_arrival && (
          <span className="rounded-md border border-[#FFB400]/40 bg-[#FFB400]/10 px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-wide text-[#FFB400]">
            New Collection
          </span>
        )}
      </div>

      <h1
        className={`mt-4 font-display text-3xl leading-tight sm:text-4xl ${TONE.heading}`}
      >
        {productInfo.name}
      </h1>

      {/* Rating & SKU */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-sm">
        <div className="flex items-center gap-1.5">
          <Stars rating={productInfo.average_rating} />
          <a href="#reviews" className={`${TONE.body} hover:text-[#FFB400]`}>
            ({productInfo.review_count} Verified Reviews)
          </a>
        </div>
        <span className={TONE.faint} aria-hidden="true">
          |
        </span>
        <span className={TONE.muted}>SKU: {currentSku}</span>
      </div>

      {/* Pricing Module */}
      <div className="mt-5">
        <p className="font-display text-3xl text-[#FFB400]">
          {formatNaira(finalPrice)}
        </p>
        {hasDiscount && (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className={`font-sans text-sm line-through ${TONE.faint}`}>
              {formatNaira(basePrice + priceAdjustment)}
            </span>
            <span className="font-sans text-xs font-semibold text-emerald-500">
              Save {formatNaira(basePrice - discountedPrice)} (
              {Math.round(productInfo.percent_discount)}% off)
            </span>
          </div>
        )}
      </div>

      {/* Colorway Selection Swatches */}
      <div className="mt-6">
        <p className={labelClass}>
          Fabric Color:{" "}
          <span className={`font-normal normal-case ${TONE.strong}`}>
            {currentColorGroup?.color_display || selectedColor}
          </span>
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
          {availableColors.map((colorObj) => {
            const isSelected = selectedColor === colorObj.color;
            const hex =
              COLOR_HEX_MAP[colorObj.color.toUpperCase()] || "#333333";

            return (
              <button
                key={colorObj.color}
                type="button"
                onClick={() => handleColorClick(colorObj.color)}
                aria-pressed={isSelected}
                className={`flex min-h-[2.5rem] items-center gap-2 rounded-full border px-3.5 py-1.5 font-sans text-xs font-semibold transition-all duration-150 ${focusRing} ${
                  isSelected
                    ? "border-[#FFB400] bg-[#FFB400]/15 text-[#FFB400] ring-2 ring-[#FFB400]/30"
                    : TONE.chip
                }`}
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full border border-white/20"
                  style={{ backgroundColor: hex }}
                />
                <span>{colorObj.color_display}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Yardage Cuts Selector */}
      <div className="mt-6">
        <div className="flex items-center justify-between">
          <p className={labelClass}>
            Fabric Cut:{" "}
            <span className={`font-normal normal-case ${TONE.strong}`}>
              {isCustomCut
                ? "Custom Yardage Cut"
                : selectedSizeObj?.size_display || selectedSize}
            </span>
          </p>
          <button
            type="button"
            className={`flex items-center gap-1.5 font-sans text-xs text-[#FFB400] hover:underline ${focusRing}`}
          >
            <Ruler size={13} /> Yardage Guide
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {sizesForColor.map((sizeObj) => (
            <button
              key={sizeObj.id}
              type="button"
              onClick={() => handleSizeSelect(sizeObj.size)}
              aria-pressed={selectedSize === sizeObj.size}
              className={`flex h-11 items-center justify-center rounded-md border px-3.5 font-sans text-xs transition-colors duration-150 ${focusRing} ${
                selectedSize === sizeObj.size
                  ? "border-[#FFB400] bg-[#FFB400]/10 font-semibold text-[#FFB400]"
                  : TONE.chip
              }`}
            >
              {sizeObj.size}
            </button>
          ))}

          <button
            type="button"
            onClick={() => handleSizeSelect("CUSTOM")}
            aria-pressed={isCustomCut}
            className={`flex h-11 items-center gap-1.5 rounded-md border px-3.5 font-sans text-xs font-semibold transition-colors duration-150 ${focusRing} ${
              isCustomCut
                ? "border-[#FFB400] bg-[#FFB400]/10 text-[#FFB400]"
                : TONE.chip
            }`}
          >
            <Scissors size={13} /> Custom Cut (Yards)
          </button>
        </div>
      </div>

      {/* Custom Yardage Request Input */}
      {isCustomCut && (
        <div className="mt-4 rounded-xl border border-[#FFB400]/40 bg-[#FFB400]/5 p-4">
          <div className="flex items-center gap-2 font-sans text-xs font-semibold text-[#FFB400]">
            <Scissors size={16} />
            <span>Bespoke Yardage Specification</span>
          </div>
          <p className={`mt-1 font-sans text-[11px] ${TONE.body}`}>
            Enter the exact length required. Continuous single-bolt cut
            guaranteed.
          </p>
          <div className="mt-3 flex items-center gap-3">
            <input
              type="number"
              min="2"
              max="50"
              placeholder="e.g. 5 Yards"
              value={customYards}
              onChange={(e) => setCustomYards(e.target.value)}
              className={`w-36 rounded-md border px-3 py-2 font-sans text-sm focus:border-[#FFB400] focus:outline-none ${TONE.field}`}
            />
            <span className={`font-sans text-xs ${TONE.muted}`}>
              Minimum order: 2 yards
            </span>
          </div>
        </div>
      )}

      {/* Stock Status Indicator */}
      <div role="status" aria-live="polite">
        {currentStock > 0 && currentStock <= 10 && (
          <p className="mt-4 font-sans text-xs text-[#FFB400]/90">
            &#9679; Rare find: Only {currentStock} bolts left in stock
          </p>
        )}
        {currentStock > 10 && (
          <p className="mt-4 font-sans text-xs text-emerald-500">
            ✓ In Stock ({currentStock} yards available on bolt)
          </p>
        )}
      </div>

      {/* Bolt Quantity Controller */}
      <div className="mt-4 flex items-center gap-4">
        <div className={`flex items-center rounded-md border ${TONE.field}`}>
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className={`flex h-11 w-11 items-center justify-center opacity-70 hover:text-[#FFB400] hover:opacity-100 ${focusRing}`}
          >
            <Minus size={14} />
          </button>
          <span
            className={`w-8 text-center font-sans text-sm ${TONE.strong}`}
            aria-live="polite"
          >
            {qty}
          </span>
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => setQty((q) => Math.min(currentStock || 50, q + 1))}
            className={`flex h-11 w-11 items-center justify-center opacity-70 hover:text-[#FFB400] hover:opacity-100 ${focusRing}`}
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {/* Main Call to Action Buttons */}
      <div className="mt-5 flex flex-col gap-3">
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!inStock}
          className={`flex items-center justify-center gap-2 rounded-md py-3.5 font-sans text-sm font-semibold transition-all duration-200 ${focusRing} ${
            inStock
              ? "bg-[#FFB400] text-[#0F0F0F] hover:scale-[1.01] hover:bg-[#FFB400]/90"
              : "cursor-not-allowed bg-neutral-300 text-neutral-500"
          }`}
        >
          {added ? (
            <>
              Added to Cart! <Check size={16} />
            </>
          ) : (
            <>
              Add to Cart <ShoppingCart size={16} />
            </>
          )}
        </button>
        <button
          type="button"
          className={`rounded-md border border-[#FFB400] py-3.5 font-sans text-sm font-semibold text-[#FFB400] transition-colors duration-200 hover:bg-[#FFB400]/10 ${focusRing}`}
        >
          Buy Now with Paystack
        </button>
      </div>

      {/* Wishlist & Social Share */}
      <div
        className={`mt-4 flex items-center gap-6 font-sans text-xs ${TONE.body}`}
      >
        <button
          type="button"
          onClick={() => setWishlisted((w) => !w)}
          aria-pressed={wishlisted}
          className={`flex items-center gap-1.5 py-1 hover:text-[#FFB400] ${focusRing}`}
        >
          <Heart
            size={15}
            className={wishlisted ? "fill-[#FFB400] text-[#FFB400]" : ""}
          />
          {wishlisted ? "Added to Wishlist" : "Save to Fabric Swatchbook"}
        </button>
        <button
          type="button"
          className={`flex items-center gap-1.5 py-1 hover:text-[#FFB400] ${focusRing}`}
        >
          <Share2 size={15} /> Share Fabric
        </button>
      </div>

      {/* Sticky Mobile/Tablet Checkout Bar (Hidden on Desktop) */}
      <div
        className={`fixed inset-x-0 bottom-0 z-30 border-t px-4 py-3 backdrop-blur lg:hidden ${TONE.bar}`}
      >
        <div className="mx-auto flex max-w-xl items-center gap-4">
          <div className="min-w-0">
            <p className={`truncate font-sans text-[11px] ${TONE.muted}`}>
              {productInfo.name}
            </p>
            <p className="font-display text-xl leading-tight text-[#FFB400]">
              {formatNaira(finalPrice)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!inStock}
            className={`ml-auto flex shrink-0 items-center justify-center gap-2 rounded-md px-5 py-3 font-sans text-sm font-semibold transition-colors duration-200 ${focusRing} ${
              inStock
                ? "bg-[#FFB400] text-[#0F0F0F] hover:bg-[#FFB400]/90"
                : "cursor-not-allowed bg-neutral-300 text-neutral-500"
            }`}
          >
            {added ? (
              <>
                Added <Check size={16} />
              </>
            ) : inStock ? (
              <>
                Add to Cart <ShoppingCart size={16} />
              </>
            ) : (
              "Sold Out"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────── Trust Feature Strip ─────────────────────────── */

function FeatureStrip() {
  return (
    <div
      className={`mt-10 grid grid-cols-2 gap-6 border-y py-6 sm:grid-cols-4 ${TONE.border}`}
    >
      {FEATURE_STRIP.map(({ icon: Icon, title, copy }) => (
        <div key={title} className="flex items-center gap-3">
          <Icon size={22} className="shrink-0 text-[#FFB400]" />
          <div>
            <p className={`font-sans text-xs font-semibold ${TONE.strong}`}>
              {title}
            </p>
            <p className={`font-sans text-[11px] ${TONE.muted}`}>{copy}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────────── Interactive Tab Sections ─────────────────────────── */

function TabsSection({ description, details, fabricCare, reviewsData }) {
  const reviewCount = reviewsData?.review_count || 0;
  const allTabs = [...TABS, `Reviews (${reviewCount})`];
  const [active, setActive] = useState(allTabs[0]);

  const contentMap = {
    Description: description,
    Details: details,
    "Fabric & Care": fabricCare,
    "Shipping & Returns":
      "Standard delivery operates within 2–4 business days across Nigeria via verified couriers. Expedited same-day dispatch available in Lagos for orders placed before 1:00 PM. Cut fabrics are inspected under LED magnifying lamps prior to tamper-proof packaging.",
  };

  return (
    <section
      id="reviews"
      className={`mt-10 scroll-mt-32 rounded-xl border p-5 sm:p-8 ${TONE.card}`}
    >
      <div
        role="tablist"
        className={`-mx-1 flex gap-x-7 overflow-x-auto border-b px-1 ${TONE.border} ${hideScrollbar}`}
      >
        {allTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={active === tab}
            onClick={() => setActive(tab)}
            className={`shrink-0 whitespace-nowrap border-b-2 pb-3 font-sans text-xs font-semibold uppercase tracking-wide transition-colors duration-150 ${focusRing} ${
              active === tab
                ? "border-[#FFB400] text-[#FFB400]"
                : `border-transparent ${TONE.muted} hover:opacity-80`
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="pt-6" role="tabpanel">
        {active.startsWith("Reviews") ? (
          <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-10">
            {/* Review Input */}
            <div className="rounded-xl border border-white/10 bg-[#151515] p-5 sm:p-6">
              <h4 className="font-sans text-sm font-semibold uppercase tracking-wide text-[#FFB400]">
                Write a Review
              </h4>
              <p className={`mt-1 font-sans text-xs ${TONE.muted}`}>
                Share your tailoring experience
              </p>
              <textarea
                rows={3}
                placeholder="How was the texture, weight, and color vibrancy?..."
                className={`mt-4 w-full resize-none rounded-md border p-3 font-sans text-sm focus:border-[#FFB400] focus:outline-none ${TONE.field}`}
              />
              <button
                type="button"
                className={`mt-3 rounded-md bg-[#FFB400] px-4 py-2 font-sans text-xs font-semibold text-[#0F0F0F] transition-all hover:scale-105 ${focusRing}`}
              >
                Submit Review
              </button>
            </div>

            {/* Reviews Feed */}
            <ul className={`divide-y ${TONE.divide}`}>
              {(reviewsData?.items?.review || []).map((r) => (
                <li key={r.id} className="py-4">
                  <div className="flex items-center justify-between">
                    <p
                      className={`font-sans text-sm font-medium ${TONE.strong}`}
                    >
                      {r.username}
                    </p>
                    <span className={`font-sans text-[11px] ${TONE.faint}`}>
                      {r.date_created}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <Stars rating={r.rating} size={12} />
                    <span className="font-sans text-[11px] text-[#FFB400]">
                      {r.rating_display}
                    </span>
                  </div>
                  <p
                    className={`mt-2 font-sans text-sm leading-relaxed ${TONE.body}`}
                  >
                    {r.comment}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p
            className={`whitespace-pre-line font-sans text-sm leading-relaxed ${TONE.body}`}
          >
            {contentMap[active] ||
              "Specification available upon fabric dispatch."}
          </p>
        )}
      </div>
    </section>
  );
}

/* ─────────────────────────── Related Products Carousel ─────────────────────────── */

function RelatedProducts({ similarProducts = [] }) {
  const scrollRef = useRef(null);

  if (similarProducts.length === 0) return null;

  const handleScroll = (direction) => {
    scrollRef.current?.scrollBy({
      left: direction === "left" ? -280 : 280,
      behavior: "smooth",
    });
  };

  const arrowClass = `absolute top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border shadow-lg backdrop-blur-md transition-all hover:scale-110 hover:border-[#FFB400] hover:bg-[#FFB400] hover:text-[#0F0F0F] sm:flex ${TONE.floatBtn} ${focusRing}`;

  return (
    <section className="mt-14" aria-labelledby="related-title">
      <div className="flex items-center gap-4">
        <span className="h-px flex-1 bg-white/10" />
        <h2
          id="related-title"
          className="whitespace-nowrap font-sans text-xs font-semibold uppercase tracking-[0.2em] text-[#FFB400]"
        >
          Complementary Luxury Textiles
        </h2>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <div className="relative mt-6">
        <button
          type="button"
          onClick={() => handleScroll("left")}
          aria-label="Previous fabrics"
          className={`${arrowClass} -left-3`}
        >
          <ChevronLeft size={22} />
        </button>

        <div
          ref={scrollRef}
          className={`-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-4 sm:mx-0 sm:gap-5 sm:px-2 ${hideScrollbar}`}
        >
          {similarProducts.map((p) => (
            <article
              key={p.id}
              className="group flex w-44 shrink-0 cursor-pointer snap-start flex-col sm:w-56"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#1A1A1A]">
                <img
                  src={p.pry_image}
                  alt={p.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>
              <h3
                className={`mt-2.5 line-clamp-1 font-sans text-sm font-medium ${TONE.heading}`}
              >
                {p.name}
              </h3>
              <p className="mt-0.5 font-sans text-sm font-semibold text-[#FFB400]">
                {formatNaira(p.discounted_price || p.price)}
              </p>
              <div className="mt-0.5 flex items-center gap-1">
                <Stars rating={p.avg_rating} size={11} />
                <span className={`font-sans text-[11px] ${TONE.muted}`}>
                  ({p.review_count})
                </span>
              </div>
            </article>
          ))}
        </div>

        <button
          type="button"
          onClick={() => handleScroll("right")}
          aria-label="Next fabrics"
          className={`${arrowClass} -right-3`}
        >
          <ChevronRight size={22} />
        </button>
      </div>
    </section>
  );
}

/* ─────────────────────────── Main Master View ─────────────────────────── */

export default function FabricsCatalogDetailsPage() {
  const data = MOCK_FABRIC_DATA;
  const [selectedColor, setSelectedColor] = useState(
    data.variant_details[0]?.color || "EMERALD",
  );

  const activeColorGroup = useMemo(() => {
    return (
      data.variant_details.find((v) => v.color === selectedColor) ||
      data.variant_details[0]
    );
  }, [selectedColor]);

  const activeImages = useMemo(() => {
    return activeColorGroup?.images?.map((img) => img.image) || [];
  }, [activeColorGroup]);

  return (
    <div className={`min-h-screen font-sans antialiased ${TONE.page}`}>
      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-8 lg:pb-16">
        {/* Semantic Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className={`mb-5 font-sans text-xs ${TONE.muted}`}
        >
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <span className="hover:text-[#FFB400] cursor-pointer">Home</span>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={12} />
            </li>
            <li>
              <span className="hover:text-[#FFB400] cursor-pointer">
                Fabrics & Textiles
              </span>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={12} />
            </li>
            <li>{data.product_info.category}</li>
            <li aria-hidden="true">
              <ChevronRight size={12} />
            </li>
            <li className="text-[#FFB400]" aria-current="page">
              {data.product_info.name}
            </li>
          </ol>
        </nav>

        {/* Dynamic Gallery & Product Info */}
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <Gallery
            images={activeImages}
            productName={data.product_info.name}
            isNewArrival={data.product_info.is_new_arrival}
            percentDiscount={data.product_info.percent_discount}
          />
          <ProductInfoPanel
            productInfo={data.product_info}
            variantDetails={data.variant_details}
            selectedColor={selectedColor}
            onColorChange={setSelectedColor}
          />
        </div>

        {/* Value Proposition Strip */}
        <FeatureStrip />

        {/* Specifications & Review Tabs */}
        <TabsSection
          description={data.product_info.description}
          details={data.product_info.details}
          fabricCare={data.product_info.fabric_care}
          reviewsData={data.reviews_data}
        />

        {/* Curated Recommendations */}
        <RelatedProducts similarProducts={data.similar_products} />
      </main>
    </div>
  );
}

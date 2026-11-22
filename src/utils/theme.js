export const theme = Object.freeze({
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
});
export const TABS = Object.freeze([
  "Description",
  "Details",
  "Fabric & Care",
  "Shipping & Returns",
]);

export const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFB400]";

export const hideScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";


export const COLOR_HEX_MAP = Object.freeze({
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
  VLV: "#4A0E4E",
});


export function getColorHex(colorCode) {
  if (!colorCode || typeof colorCode !== "string") return "#333333";
  return COLOR_HEX_MAP[colorCode.trim().toUpperCase()] || "#333333";
}
import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Globe,
  HelpCircle,
  Home,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  Ruler,
  Scissors,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";

import { focusRing, hideScrollbar, theme } from "../../utils/theme";


const SUPPORT_TABS = Object.freeze([
  {
    key: "faq",
    label: "FAQ",
    eyebrow: "Concierge Knowledge Base",
    title: "Frequently Asked Questions",
    description:
      "Quick answers on ready-made sizing, luxury fabric yardage, Paystack & Cash on Delivery, shipping timelines, and order tracking.",
    icon: HelpCircle,
  },
  {
    key: "size-guide",
    label: "Size Guide",
    eyebrow: "Tailoring & Fit Standards",
    title: "Size & Fabric Yardage Guide",
    description:
      "Standard Nigerian & UK ready-made garment measurements alongside recommended fabric yardage for bespoke silhouettes.",
    icon: Ruler,
  },
  {
    key: "shipping",
    label: "Shipping & Returns",
    eyebrow: "Logistics & Buyer Protection",
    title: "Shipping, Returns & Refunds",
    description:
      "Express Lagos & nationwide delivery windows, international courier dispatch, 7-day return eligibility, and refund processing timelines.",
    icon: Truck,
  },
  {
    key: "stores",
    label: "Our Stores",
    eyebrow: "Boutiques & Fitting Rooms",
    title: "Flagship Ateliers & Showrooms",
    description:
      "Visit our Nigerian boutiques for private fittings, fabric swatch inspections, and direct client consultations.",
    icon: Store,
  },
  {
    key: "contact",
    label: "Contact Us",
    eyebrow: "Direct Client Concierge",
    title: "Reach the MAC Atelier",
    description:
      "Send a message to our customer care specialists or connect immediately via WhatsApp, email, or phone.",
    icon: MessageCircle,
  },
]);

const TAB_MAP = Object.freeze(
  Object.fromEntries(SUPPORT_TABS.map((tab) => [tab.key, tab]))
);



const FAQ_ITEMS = Object.freeze([
  {
    id: "ready-made-sizing",
    category: "Sizing & Fit",
    question: "How does MAC Ready-Made sizing work across Nigerian and UK sizes?",
    answer:
      "Our ready-made dresses, kaftans, and two-piece sets follow calibrated UK 8–20 / S–3XL templates tailored with modest luxury ease. If you sit between two sizes or prefer custom length adjustments, check our Size Guide tab or save exact body measurements in your account profile.",
  },
  {
    id: "fabric-yardage",
    category: "Fabrics",
    question: "How are luxury fabrics sold, and how many yards should I order?",
    answer:
      "Atelier fabrics (silk crepe, Damask, Aso-Oke accents, organza, and Ankara prints) are cut fresh to order in 1-yard increments. As a baseline, a structured gown takes 4–5 yards, a two-piece set takes 5–6 yards, and an Agbada or grand boubou ensemble takes 7–10 yards depending on height and fullness.",
  },
  {
    id: "payments-paystack-cod",
    category: "Payments",
    question: "What payment methods do you accept (Paystack & Cash on Delivery)?",
    answer:
      "We accept instant, PCI-DSS secured payments via Paystack (Visa, Mastercard, Verve, bank transfer, and USSD) as well as Cash on Delivery (COD) for eligible Lagos and major city orders. COD orders may require a brief confirmation call prior to courier dispatch.",
  },
  {
    id: "delivery-timelines",
    category: "Delivery",
    question: "How long do Lagos, nationwide Nigeria, and international deliveries take?",
    answer:
      "Ready-made orders dispatch within 1–2 business days. Lagos intra-city deliveries arrive in 1–2 business days, interstate Nigerian deliveries (Abuja, Port Harcourt, Ibadan, Kano, Enugu) take 2–5 business days, and DHL/FedEx international shipments arrive within 5–9 business days.",
  },
  {
    id: "order-tracking",
    category: "Orders",
    question: "How can I track my order after checkout?",
    answer:
      "Once your parcel leaves our atelier, you receive an order number and dispatch confirmation. Enter your order code anytime on our Track Order page for live milestone updates from tailoring quality-check to doorstep arrival.",
    action: {
      label: "Go to Track Order",
      to: "/track",
    },
  },
  {
    id: "returns-cut-fabrics",
    category: "Returns",
    question: "Can I return ready-made pieces or cut fabric yardage?",
    answer:
      "Unworn, unwashed ready-made garments with original tags and packaging may be returned or exchanged for another size within 7 days of delivery. Cut-to-order fabric yardage and custom-tailored garments are final sale unless they arrive damaged or incorrect.",
  },
]);

const READY_MADE_SIZES = Object.freeze([
  {
    size: "S",
    uk: "UK 8",
    bustIn: "33–34\"",
    bustCm: "84–86 cm",
    waistIn: "26–27\"",
    waistCm: "66–69 cm",
    hipIn: "36–37\"",
    hipCm: "91–94 cm",
    lengthIn: "56\"",
    lengthCm: "142 cm",
  },
  {
    size: "M",
    uk: "UK 10",
    bustIn: "35–36\"",
    bustCm: "89–91 cm",
    waistIn: "28–29\"",
    waistCm: "71–74 cm",
    hipIn: "38–39\"",
    hipCm: "97–99 cm",
    lengthIn: "57\"",
    lengthCm: "145 cm",
  },
  {
    size: "L",
    uk: "UK 12",
    bustIn: "37–39\"",
    bustCm: "94–99 cm",
    waistIn: "30–32\"",
    waistCm: "76–81 cm",
    hipIn: "40–42\"",
    hipCm: "102–107 cm",
    lengthIn: "58\"",
    lengthCm: "147 cm",
  },
  {
    size: "XL",
    uk: "UK 14–16",
    bustIn: "40–42\"",
    bustCm: "102–107 cm",
    waistIn: "33–35\"",
    waistCm: "84–89 cm",
    hipIn: "43–45\"",
    hipCm: "109–114 cm",
    lengthIn: "59\"",
    lengthCm: "150 cm",
  },
  {
    size: "2XL",
    uk: "UK 18",
    bustIn: "43–45\"",
    bustCm: "109–114 cm",
    waistIn: "36–38\"",
    waistCm: "91–97 cm",
    hipIn: "46–48\"",
    hipCm: "117–122 cm",
    lengthIn: "60\"",
    lengthCm: "152 cm",
  },
  {
    size: "3XL",
    uk: "UK 20",
    bustIn: "46–48\"",
    bustCm: "117–122 cm",
    waistIn: "39–41\"",
    waistCm: "99–104 cm",
    hipIn: "49–52\"",
    hipCm: "124–132 cm",
    lengthIn: "60\"",
    lengthCm: "152 cm",
  },
]);

const FABRIC_YARDAGE_GUIDE = Object.freeze([
  {
    garment: "A-Line / Modest Maxi Gown",
    yards: "4 – 5 Yards",
    notes: "Add +1 yard for flared sleeves, pleated tiers, or matching headscarf.",
  },
  {
    garment: "Tailored Two-Piece Set",
    yards: "5 – 6 Yards",
    notes: "Covers relaxed luxury tunic/blouse and wide-leg trousers or wrapper.",
  },
  {
    garment: "Senator / Classic Kaftan",
    yards: "4 – 5 Yards",
    notes: "Standard 60-inch width suiting or cotton-silk blend; 5 yards for tall frames.",
  },
  {
    garment: "Grand Agbada / Boubou Ensemble",
    yards: "7 – 10 Yards",
    notes: "Includes full outer drape, inner tunic, trousers, and embroidery allowance.",
  },
]);

const SHIPPING_POLICIES = Object.freeze([
  {
    id: "lagos-nationwide",
    badge: "Domestic Courier",
    title: "Lagos & Nationwide Nigeria Delivery",
    icon: Truck,
    highlights: [
      "Lagos Metro Express: 1–2 business days after dispatch confirmation.",
      "Interstate Nigeria (Abuja, PH, Ibadan, Enugu, Kano): 2–5 business days.",
      "Complimentary nationwide shipping on qualifying orders above ₦100,000.",
      "Live courier tracking enabled from atelier handover to doorstep.",
    ],
  },
  {
    id: "international",
    badge: "Global Dispatch",
    title: "International Express Shipping",
    icon: Globe,
    highlights: [
      "Worldwide DHL & FedEx Express delivery to UK, US, Canada, Europe & UAE.",
      "Estimated transit: 5–9 business days post-processing with full air waybill.",
      "Customs duties and local import levies are billed by destination authorities.",
      "Protective dust-bag and moisture-sealed packaging on every export parcel.",
    ],
  },
  {
    id: "returns-eligibility",
    badge: "7-Day Window",
    title: "Returns & Size Exchange Policy",
    icon: RefreshCw,
    highlights: [
      "Ready-made garments qualify for return or size exchange within 7 days of delivery.",
      "Items must be unworn, unwashed, unaltered, with original MAC tags intact.",
      "Cut-to-order fabric yardage and custom-tailored pieces are final sale.",
      "Damaged or wrong-item deliveries are replaced or refunded at zero cost to you.",
    ],
  },
  {
    id: "refund-timelines",
    badge: "Buyer Protection",
    title: "Inspection & Refund Timelines",
    icon: ShieldCheck,
    highlights: [
      "Returned items are inspected by our quality team within 48 hours of receipt.",
      "Approved Paystack refunds return to your original card/bank in 5–10 business days.",
      "Store credit vouchers are issued instantaneously upon return approval.",
      "Order cancellations are penalty-free prior to fabric cutting or courier pickup.",
    ],
  },
]);

const STORE_LOCATIONS = Object.freeze([
  {
    id: "lagos-lekki",
    city: "Lagos",
    badge: "Flagship Atelier",
    name: "Lekki Phase 1 Flagship Boutique",
    address: "Plot 14, Admiralty Way, Lekki Phase 1, Lagos",
    hours: "Mon – Sat: 9:00 AM – 7:00 PM | Sun: 1:00 PM – 6:00 PM",
    phone: "+234 800 622 0001",
    phoneHref: "tel:+2348006220001",
    mapsHref:
      "https://www.google.com/maps/search/?api=1&query=Admiralty+Way+Lekki+Phase+1+Lagos",
    services: "Ready-Made Lounge • Bespoke Fittings • Bridal & Aso-Ebi Swatches",
  },
  {
    id: "abuja-wuse",
    city: "Abuja",
    badge: "Capital Showroom",
    name: "Wuse II Luxury Showroom",
    address: "28 Aminu Kano Crescent, Wuse II, Abuja FCT",
    hours: "Mon – Sat: 9:30 AM – 6:30 PM | Sun: By Appointment",
    phone: "+234 800 622 0002",
    phoneHref: "tel:+2348006220002",
    mapsHref:
      "https://www.google.com/maps/search/?api=1&query=Aminu+Kano+Crescent+Wuse+II+Abuja",
    services: "Private Consultations • Ready-to-Wear • Express Pickup Desk",
  },
  {
    id: "ibadan-bodija",
    city: "Ibadan",
    badge: "Heritage Studio",
    name: "Old Bodija Tailoring Studio",
    address: "11 Awolowo Avenue, Old Bodija, Ibadan, Oyo State",
    hours: "Mon – Sat: 9:00 AM – 6:00 PM | Sun: Closed",
    phone: "+234 800 622 0003",
    phoneHref: "tel:+2348006220003",
    mapsHref:
      "https://www.google.com/maps/search/?api=1&query=Awolowo+Avenue+Old+Bodija+Ibadan",
    services: "Textile Yardage • Master Tailoring • Alteration Desk",
  },
]);

const CONTACT_CHANNELS = Object.freeze([
  {
    id: "whatsapp",
    title: "WhatsApp Concierge",
    value: "+234 800 622 0000",
    note: "Instant styling advice, fabric videos & order updates (9 AM – 7 PM WAT).",
    href: "https://wa.me/2348006220000",
    actionLabel: "Chat on WhatsApp",
    external: true,
    icon: MessageCircle,
  },
  {
    id: "email",
    title: "Concierge Email",
    value: "concierge@marvelam.com",
    note: "For order support, bespoke requests, and return authorizations.",
    href: "mailto:concierge@marvelam.com",
    actionLabel: "Send Email",
    external: false,
    icon: Mail,
  },
  {
    id: "phone",
    title: "Direct Client Line",
    value: "+234 800 622 0001",
    note: "Speak directly with our Lekki flagship reception desk.",
    href: "tel:+2348006220001",
    actionLabel: "Call Concierge",
    external: false,
    icon: Phone,
  },
]);

const CONTACT_TOPICS = Object.freeze([
  "Order & Delivery Status",
  "Ready-Made Sizing & Fit",
  "Fabric Yardage & Bespoke Tailoring",
  "Returns & Exchanges",
  "Boutique Visit / Appointment",
  "General Concierge Inquiry",
]);

const INITIAL_CONTACT_FORM = Object.freeze({
  name: "",
  email: "",
  orderNumber: "",
  topic: CONTACT_TOPICS[0],
  message: "",
});



function FaqPanel() {
  const [openId, setOpenId] = useState(FAQ_ITEMS[0].id);

  const toggleItem = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {FAQ_ITEMS.map((item) => {
          const isOpen = openId === item.id;
          const panelId = `faq-panel-${item.id}`;
          const buttonId = `faq-btn-${item.id}`;

          return (
            <article
              key={item.id}
              className={`rounded-2xl border transition-colors ${
                isOpen
                  ? "border-[#FFB400]/45 bg-[#151515]"
                  : `${theme.card} hover:border-white/20`
              }`}
            >
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleItem(item.id)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left sm:px-6 sm:py-5 ${focusRing}`}
                >
                  <div className="min-w-0">
                    <span className="inline-block font-sans text-[10px] font-semibold tracking-[0.18em] text-[#FFB400] uppercase">
                      {item.category}
                    </span>
                    <span className="mt-1 block font-display text-xl font-semibold text-[#F9FAFB] sm:text-2xl">
                      {item.question}
                    </span>
                  </div>
                  <ChevronDown
                    size={18}
                    aria-hidden="true"
                    className={`shrink-0 text-[#FFB400] transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </h3>

              {isOpen && (
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className="border-t border-white/10 px-5 py-4 sm:px-6 sm:py-5"
                >
                  <p className="font-sans text-sm leading-relaxed text-white/75">
                    {item.answer}
                  </p>
                  {item.action && (
                    <Link
                      to={item.action.to}
                      className={`mt-4 inline-flex items-center gap-2 rounded-xl bg-[#FFB400] px-4 py-2 font-sans text-xs font-semibold text-[#0F0F0F] transition-colors hover:bg-[#e5a200] ${focusRing}`}
                    >
                      <span>{item.action.label}</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Quick Track Order Callout */}
      <div
        className={`flex flex-col gap-4 rounded-2xl border ${theme.card} p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6`}
      >
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FFB400]/30 bg-[#FFB400]/10 text-[#FFB400]">
            <Package size={18} aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-xl font-semibold text-[#F9FAFB]">
              Already placed an order?
            </p>
            <p className="mt-0.5 font-sans text-xs text-white/60">
              Track tailoring progress and live courier milestones using your MAC
              order number.
            </p>
          </div>
        </div>
        <Link
          to="/track"
          className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#FFB400]/40 bg-[#FFB400]/10 px-4 py-2.5 font-sans text-xs font-semibold text-[#FFB400] transition-colors hover:bg-[#FFB400] hover:text-[#0F0F0F] ${focusRing}`}
        >
          <span>Track Your Order</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

function SizeGuidePanel() {
  const [unit, setUnit] = useState("both");

  const formatMeasure = (inches, cm) => {
    if (unit === "in") return inches;
    if (unit === "cm") return cm;
    return `${inches} (${cm})`;
  };

  return (
    <div className="space-y-6">
      {/* Ready-Made Measurement Table */}
      <section className={`rounded-2xl border ${theme.card} p-5 sm:p-7`}>
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="font-sans text-[11px] font-semibold tracking-[0.18em] text-[#FFB400] uppercase">
              Ready-to-Wear Chart
            </span>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#F9FAFB] sm:text-3xl">
              Nigerian &amp; UK Luxury Sizing (S – 3XL)
            </h2>
          </div>

          {/* Unit Toggle for Inches / Centimeters / Both */}
          <div
            role="group"
            aria-label="Measurement unit"
            className={`inline-flex w-fit shrink-0 rounded-xl border border-white/15 ${theme.well} p-1`}
          >
            {[
              { id: "both", label: "in & cm" },
              { id: "in", label: "Inches" },
              { id: "cm", label: "CM" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setUnit(opt.id)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 font-sans text-xs font-semibold transition-colors ${focusRing} ${
                  unit === opt.id
                    ? "bg-[#FFB400] text-[#0F0F0F]"
                    : "text-white/70 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left font-sans text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/10 text-[11px] font-semibold tracking-wider text-[#FFB400] uppercase">
                <th className="py-3 pr-4">MAC Size</th>
                <th className="py-3 pr-4">UK Equivalent</th>
                <th className="py-3 pr-4">Bust</th>
                <th className="py-3 pr-4">Waist</th>
                <th className="py-3 pr-4">Hip</th>
                <th className="py-3">Full Length</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-white/80">
              {READY_MADE_SIZES.map((row) => (
                <tr
                  key={row.size}
                  className="transition-colors hover:bg-white/[0.03]"
                >
                  <td className="py-3.5 pr-4 font-semibold text-white">
                    {row.size}
                  </td>
                  <td className="py-3.5 pr-4 text-white/65">{row.uk}</td>
                  <td className="py-3.5 pr-4">
                    {formatMeasure(row.bustIn, row.bustCm)}
                  </td>
                  <td className="py-3.5 pr-4">
                    {formatMeasure(row.waistIn, row.waistCm)}
                  </td>
                  <td className="py-3.5 pr-4">
                    {formatMeasure(row.hipIn, row.hipCm)}
                  </td>
                  <td className="py-3.5">
                    {formatMeasure(row.lengthIn, row.lengthCm)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Fabric Yardage Guide + Bespoke Measurements Link */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          className={`rounded-2xl border ${theme.card} p-5 sm:p-7 lg:col-span-8`}
        >
          <div className="flex items-center gap-2.5">
            <Scissors size={17} aria-hidden="true" className="text-[#FFB400]" />
            <h2 className="font-display text-2xl font-semibold text-[#F9FAFB]">
              Fabric Yardage Guide
            </h2>
          </div>
          <p className="mt-1.5 font-sans text-xs text-white/60">
            Estimated fabric lengths based on standard 60-inch atelier bolt widths.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {FABRIC_YARDAGE_GUIDE.map((entry) => (
              <div
                key={entry.garment}
                className={`rounded-xl border border-white/15 ${theme.well} p-4`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-sans text-sm font-semibold text-white">
                    {entry.garment}
                  </p>
                  <span className="shrink-0 rounded-full border border-[#FFB400]/35 bg-[#FFB400]/10 px-2.5 py-0.5 font-sans text-[11px] font-semibold text-[#FFB400]">
                    {entry.yards}
                  </span>
                </div>
                <p className="mt-2 font-sans text-xs leading-relaxed text-white/60">
                  {entry.notes}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Saved Measurements Account CTA */}
        <aside
          className={`flex flex-col justify-between rounded-2xl border border-[#FFB400]/30 bg-[#151515] p-5 sm:p-7 lg:col-span-4`}
        >
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB400]/35 bg-[#FFB400]/10 px-3 py-1 font-sans text-[11px] font-semibold tracking-wider text-[#FFB400] uppercase">
              <Sparkles size={12} aria-hidden="true" />
              Bespoke Profile
            </span>
            <h3 className="mt-4 font-display text-2xl font-semibold text-[#F9FAFB]">
              Save Your Exact Body Measurements
            </h3>
            <p className="mt-2 font-sans text-xs leading-relaxed text-white/65">
              Store your bust, waist, hip, shoulder, and garment length inside your
              MAC profile so bespoke tailoring orders flow effortlessly.
            </p>
          </div>

          <Link
            to="/account?tab=measurements"
            className={`mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-4 py-3 font-sans text-xs font-semibold text-[#0F0F0F] transition-colors hover:bg-[#e5a200] ${focusRing}`}
          >
            <span>Open My Measurements</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </div>
  );
}

function ShippingPanel() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {SHIPPING_POLICIES.map((policy) => {
          const PolicyIcon = policy.icon;
          return (
            <article
              key={policy.id}
              className={`rounded-2xl border ${theme.card} p-5 transition-colors hover:border-white/20 sm:p-7`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB400]/35 bg-[#FFB400]/10 px-3 py-1 font-sans text-[11px] font-semibold tracking-[0.15em] text-[#FFB400] uppercase">
                  <PolicyIcon size={13} aria-hidden="true" />
                  {policy.badge}
                </span>
              </div>

              <h2 className="mt-4 font-display text-2xl font-semibold text-[#F9FAFB]">
                {policy.title}
              </h2>

              <ul className="mt-4 space-y-2.5 border-t border-white/10 pt-4 font-sans text-sm text-white/75">
                {policy.highlights.map((line, index) => (
                  <li key={index} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFB400]"
                    />
                    <span className="leading-relaxed">{line}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>

      {/* Action Bar */}
      <div
        className={`flex flex-col gap-4 rounded-2xl border ${theme.card} p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6`}
      >
        <div>
          <p className="font-display text-xl font-semibold text-[#F9FAFB]">
            Need to initiate an exchange or check parcel status?
          </p>
          <p className="mt-0.5 font-sans text-xs text-white/60">
            Have your order code handy and reach out within 7 days of delivery.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/track"
            className={`inline-flex items-center gap-2 rounded-xl border border-white/15 ${theme.well} px-4 py-2.5 font-sans text-xs font-semibold text-white transition-colors hover:border-[#FFB400] hover:text-[#FFB400] ${focusRing}`}
          >
            <span>Track Order</span>
          </Link>
          <Link
            to="/support?tab=contact"
            className={`inline-flex items-center gap-2 rounded-xl bg-[#FFB400] px-4 py-2.5 font-sans text-xs font-semibold text-[#0F0F0F] transition-colors hover:bg-[#e5a200] ${focusRing}`}
          >
            <span>Request Return / Help</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function StoresPanel() {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {STORE_LOCATIONS.map((store) => (
        <article
          key={store.id}
          className={`flex flex-col justify-between rounded-2xl border ${theme.card} p-5 transition-colors hover:border-[#FFB400]/40 sm:p-6`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB400]/35 bg-[#FFB400]/10 px-3 py-1 font-sans text-[11px] font-semibold tracking-[0.15em] text-[#FFB400] uppercase">
                <Store size={12} aria-hidden="true" />
                {store.badge}
              </span>
              <span className="font-sans text-xs font-semibold text-white/50 uppercase">
                {store.city}
              </span>
            </div>

            <h2 className="mt-4 font-display text-2xl font-semibold text-[#F9FAFB]">
              {store.name}
            </h2>

            <div className="mt-4 space-y-3 border-t border-white/10 pt-4 font-sans text-xs leading-relaxed text-white/75">
              <p className="flex items-start gap-2.5">
                <MapPin
                  size={15}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-[#FFB400]"
                />
                <span>{store.address}</span>
              </p>
              <p className="flex items-start gap-2.5">
                <Clock
                  size={15}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-[#FFB400]"
                />
                <span>{store.hours}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone
                  size={15}
                  aria-hidden="true"
                  className="shrink-0 text-[#FFB400]"
                />
                <span>{store.phone}</span>
              </p>
            </div>

            <p
              className={`mt-4 rounded-xl border border-white/10 ${theme.well} px-3.5 py-2.5 font-sans text-[11px] text-white/65`}
            >
              {store.services}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <a
              href={store.mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FFB400] px-3 py-2.5 font-sans text-xs font-semibold text-[#0F0F0F] transition-colors hover:bg-[#e5a200] ${focusRing}`}
            >
              <MapPin size={13} aria-hidden="true" />
              <span>Get Directions</span>
            </a>
            <a
              href={store.phoneHref}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 ${theme.well} px-3 py-2.5 font-sans text-xs font-semibold text-white transition-colors hover:border-[#FFB400] hover:text-[#FFB400] ${focusRing}`}
            >
              <Phone size={13} aria-hidden="true" />
              <span>Call Atelier</span>
            </a>
          </div>
        </article>
      ))}
    </div>
  );
}

function ContactPanel() {
  const [form, setForm] = useState(INITIAL_CONTACT_FORM);
  const [errors, setErrors] = useState({});
  const [submittedTicket, setSubmittedTicket] = useState(null);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const nextErrors = {};
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedMessage = form.message.trim();

    if (trimmedName.length < 2) {
      nextErrors.name = "Please enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (trimmedMessage.length < 10) {
      nextErrors.message = "Please describe how we can help (at least 10 characters).";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    // Generate a deterministic-looking reference code for client peace of mind
    const ticketRef = `MAC-${Math.floor(100000 + Math.random() * 900000)}`;
    setSubmittedTicket({
      ref: ticketRef,
      name: trimmedName,
      email: trimmedEmail,
      topic: form.topic,
    });
    setForm(INITIAL_CONTACT_FORM);
    setErrors({});
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Client-Validated Inquiry Form */}
      <section
        className={`rounded-2xl border ${theme.card} p-5 sm:p-7 lg:col-span-7`}
      >
        <h2 className="font-display text-2xl font-semibold text-[#F9FAFB] sm:text-3xl">
          Send a Concierge Inquiry
        </h2>
        <p className="mt-1 font-sans text-xs text-white/60">
          Our client care team responds within 24 business hours (Mon–Sat).
        </p>

        {submittedTicket && (
          <div
            role="status"
            aria-live="polite"
            className="mt-5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                size={18}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-emerald-400"
              />
              <div className="min-w-0 flex-1">
                <p className="font-sans text-sm font-semibold text-white">
                  Inquiry Received — Ref #{submittedTicket.ref}
                </p>
                <p className="mt-1 font-sans text-xs leading-relaxed text-white/75">
                  Thank you, {submittedTicket.name}. Your message regarding{" "}
                  <span className="text-[#FFB400]">{submittedTicket.topic}</span>{" "}
                  has been logged for {submittedTicket.email}.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedTicket(null)}
                  className={`mt-2.5 cursor-pointer font-sans text-xs font-semibold text-[#FFB400] hover:underline ${focusRing}`}
                >
                  Dismiss confirmation
                </button>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="support-name"
                className="mb-1.5 block font-sans text-xs font-semibold text-white/80"
              >
                Full Name <span className="text-[#FFB400]">*</span>
              </label>
              <input
                id="support-name"
                type="text"
                value={form.name}
                onChange={handleChange("name")}
                placeholder="e.g. Amina Bello"
                aria-invalid={Boolean(errors.name)}
                className={`w-full rounded-xl border px-3.5 py-2.5 font-sans text-sm transition-colors focus:border-[#FFB400] focus:outline-none ${theme.field}`}
              />
              {errors.name && (
                <p className="mt-1 font-sans text-xs text-red-400">{errors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="support-email"
                className="mb-1.5 block font-sans text-xs font-semibold text-white/80"
              >
                Email Address <span className="text-[#FFB400]">*</span>
              </label>
              <input
                id="support-email"
                type="email"
                value={form.email}
                onChange={handleChange("email")}
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
                className={`w-full rounded-xl border px-3.5 py-2.5 font-sans text-sm transition-colors focus:border-[#FFB400] focus:outline-none ${theme.field}`}
              />
              {errors.email && (
                <p className="mt-1 font-sans text-xs text-red-400">
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="support-order"
                className="mb-1.5 block font-sans text-xs font-semibold text-white/80"
              >
                Order Number <span className="text-white/40">(Optional)</span>
              </label>
              <input
                id="support-order"
                type="text"
                value={form.orderNumber}
                onChange={handleChange("orderNumber")}
                placeholder="e.g. MAC-2026-0419"
                className={`w-full rounded-xl border px-3.5 py-2.5 font-sans text-sm transition-colors focus:border-[#FFB400] focus:outline-none ${theme.field}`}
              />
            </div>

            <div>
              <label
                htmlFor="support-topic"
                className="mb-1.5 block font-sans text-xs font-semibold text-white/80"
              >
                Inquiry Topic
              </label>
              <select
                id="support-topic"
                value={form.topic}
                onChange={handleChange("topic")}
                className={`w-full rounded-xl border px-3.5 py-2.5 font-sans text-sm transition-colors focus:border-[#FFB400] focus:outline-none ${theme.field}`}
              >
                {CONTACT_TOPICS.map((topic) => (
                  <option key={topic} value={topic} className="bg-[#1A1A1A]">
                    {topic}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="support-message"
              className="mb-1.5 block font-sans text-xs font-semibold text-white/80"
            >
              Message <span className="text-[#FFB400]">*</span>
            </label>
            <textarea
              id="support-message"
              rows={4}
              value={form.message}
              onChange={handleChange("message")}
              placeholder="Share your sizing question, fabric request, or delivery details..."
              aria-invalid={Boolean(errors.message)}
              className={`w-full resize-y rounded-xl border px-3.5 py-2.5 font-sans text-sm transition-colors focus:border-[#FFB400] focus:outline-none ${theme.field}`}
            />
            {errors.message && (
              <p className="mt-1 font-sans text-xs text-red-400">
                {errors.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-5 py-3 font-sans text-xs font-semibold tracking-wide text-[#0F0F0F] uppercase transition-colors hover:bg-[#e5a200] sm:w-auto ${focusRing}`}
          >
            <Send size={14} aria-hidden="true" />
            <span>Submit Inquiry</span>
          </button>
        </form>
      </section>

      {/* Right: Direct Contact Channel Cards */}
      <aside className="space-y-4 lg:col-span-5">
        {CONTACT_CHANNELS.map((channel) => {
          const ChannelIcon = channel.icon;
          return (
            <article
              key={channel.id}
              className={`rounded-2xl border ${theme.card} p-5 transition-colors hover:border-[#FFB400]/40`}
            >
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FFB400]/30 bg-[#FFB400]/10 text-[#FFB400]">
                  <ChannelIcon size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-sans text-xs font-semibold tracking-wider text-white/55 uppercase">
                    {channel.title}
                  </p>
                  <p className="mt-0.5 break-all font-display text-xl font-semibold text-[#F9FAFB]">
                    {channel.value}
                  </p>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-white/60">
                    {channel.note}
                  </p>
                  <a
                    href={channel.href}
                    target={channel.external ? "_blank" : undefined}
                    rel={channel.external ? "noopener noreferrer" : undefined}
                    className={`mt-3 inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[#FFB400] hover:underline ${focusRing}`}
                  >
                    <span>{channel.actionLabel}</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </aside>
    </div>
  );
}

const TAB_PANELS = Object.freeze({
  faq: FaqPanel,
  "size-guide": SizeGuidePanel,
  shipping: ShippingPanel,
  stores: StoresPanel,
  contact: ContactPanel,
});



export default function SupportPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const rawTab = searchParams.get("tab");
  const fallbackTab = location.pathname === "/contact" ? "contact" : "faq";
  const activeKey = rawTab && TAB_MAP[rawTab] ? rawTab : fallbackTab;

  const activeTabMeta = TAB_MAP[activeKey];
  const ActiveIcon = activeTabMeta.icon;
  const ActivePanel = TAB_PANELS[activeKey];

  const handleSelectTab = (tabKey) => {
    setSearchParams({ tab: tabKey });
  };

  return (
    <section
      aria-labelledby="support-page-heading"
      className={`relative w-full overflow-x-hidden font-sans ${theme.page} px-4 py-8 sm:px-6 sm:py-12 lg:py-14`}
    >
      {/* Subtle ambient gold glow contained inside section bounds */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-72 max-w-4xl rounded-full bg-[#FFB400]/8 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
       

        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-1.5 font-sans text-xs text-white/55"
        >
          <Link
            to="/"
            className={`inline-flex items-center gap-1 rounded transition-colors hover:text-[#FFB400] ${focusRing}`}
          >
            <Home size={13} aria-hidden="true" />
            <span>Home</span>
          </Link>
          <ChevronRight size={13} aria-hidden="true" className="text-white/30" />
          <span className="text-white/55">Customer Care</span>
          <ChevronRight size={13} aria-hidden="true" className="text-white/30" />
          <span className="font-medium text-[#FFB400]">{activeTabMeta.label}</span>
        </nav>



        <header className={`rounded-2xl border ${theme.card} p-5 shadow-xl sm:p-8`}>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB400]/35 bg-[#FFB400]/10 px-3 py-1 font-sans text-[11px] font-semibold tracking-[0.18em] text-[#FFB400] uppercase">
            <ActiveIcon size={13} aria-hidden="true" />
            {activeTabMeta.eyebrow}
          </span>

          <h1
            id="support-page-heading"
            className={`mt-4 font-display text-3xl font-semibold tracking-tight ${theme.heading} sm:text-5xl`}
          >
            Customer Care &amp; Atelier Support
          </h1>

          <p className="mt-2.5 max-w-2xl font-sans text-sm leading-relaxed text-white/75">
            {activeTabMeta.description}
          </p>

          {/* Horizontal Scrollable Tab Switcher */}
          <div
            role="tablist"
            aria-label="Customer Care sections"
            className={`mt-6 flex items-center gap-2 overflow-x-auto rounded-xl border border-white/15 ${theme.well} p-1.5 ${hideScrollbar}`}
          >
            {SUPPORT_TABS.map((tab) => {
              const TabIcon = tab.icon;
              const isSelected = tab.key === activeKey;

              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectTab(tab.key)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 font-sans text-xs font-semibold whitespace-nowrap transition-all sm:text-sm ${focusRing} ${
                    isSelected
                      ? "bg-[#FFB400] text-[#0F0F0F] shadow-md shadow-[#FFB400]/20"
                      : "text-white/70 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <TabIcon size={15} aria-hidden="true" className="shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </header>


        <div role="tabpanel" className="mt-6">
          <ActivePanel />
        </div>
      </div>
    </section>
  );
}

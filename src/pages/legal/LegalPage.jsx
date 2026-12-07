// ============================================================================
// FILE: src/pages/legal/LegalPage.jsx
// MODULE: Marvelam Apparel & Clothing (MAC) — Legal Documentation Center
// ARCHITECTURE: Single DRY, data-driven view for /terms and /privacy (0 API calls)
// ============================================================================

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronRight,
  FileText,
  Home,
  Info,
  Mail,
  Scale,
  ShieldCheck,
} from "lucide-react";

import { focusRing, hideScrollbar, theme } from "../../utils/theme";

// ============================================================================
// SECTION 1: STRUCTURED LEGAL DOCUMENTS DATA MAP
// ============================================================================
// What this does: Stores both the Terms & Conditions and Privacy Policy in a
// single immutable dictionary so one shared layout renders either document.
// In simple English: Like keeping two official store handbooks in the same
// binder format—the binder frame stays identical, only the pages inside swap.

const LEGAL_DOCS = Object.freeze({
  terms: {
    key: "terms",
    path: "/terms",
    title: "Terms & Conditions",
    shortTitle: "Terms & Conditions",
    badge: "Store Agreement",
    lastUpdated: "December 2026",
    icon: Scale,
    summary:
      "These terms govern your use of the Marvelam Apparel & Clothing (MAC) digital storefront, bespoke tailoring orders, luxury fabric purchases, and nationwide delivery services.",
    sections: [
      {
        id: "terms-account-eligibility",
        number: "01",
        title: "Account & Eligibility",
        paragraphs: [
          "By creating an account or placing an order with Marvelam Apparel & Clothing (MAC), you confirm that you are at least 18 years old or shopping under the supervision of a parent or legal guardian, and that all registration details you submit are accurate and current.",
          "You are responsible for safeguarding your account password and restricting access to your device. Any order placed or measurement profile updated through your authenticated session is treated as authorized by you. Notify us immediately if you suspect unauthorized account activity.",
        ],
      },
      {
        id: "terms-ready-made-fabrics",
        number: "02",
        title: "Ready-Made & Luxury Fabric Orders",
        paragraphs: [
          "MAC offers curated ready-to-wear modest luxury garments alongside authentic atelier textiles sold by the yard. Product photography is captured under calibrated studio lighting; slight variations in screen calibration or hand-dyed fabric weave may occur.",
          "All ready-made garments and cut-to-order fabric lengths remain subject to live inventory availability at checkout. If a rare textile sells out before dispatch, our atelier concierge will contact you promptly with an equivalent replacement option or a full refund.",
        ],
      },
      {
        id: "terms-pricing-payments",
        number: "03",
        title: "Pricing in Naira (₦) & Payments",
        paragraphs: [
          "All catalog prices, tailoring fees, and nationwide delivery charges are listed and billed in Nigerian Naira (₦), inclusive of applicable statutory charges unless explicitly stated otherwise at checkout.",
          "We accept verified online payments via Paystack (debit/credit cards, bank transfer, and USSD) as well as Cash on Delivery (COD) for eligible locations. Paystack orders are confirmed upon payment authorization; COD orders may require phone confirmation prior to dispatch.",
        ],
      },
      {
        id: "terms-bespoke-tailoring",
        number: "04",
        title: "Bespoke Tailoring & Sizing Accuracy",
        paragraphs: [
          "For bespoke or custom-fitted pieces, garments are cut and finished specifically to the measurements, length preferences, and silhouette notes provided at the time of order. Please review our size guide or verify body measurements carefully before confirming checkout.",
          "Because custom-tailored garments and cut fabric yardage are prepared specifically for your order, MAC cannot accept responsibility for fit discrepancies resulting from inaccurate customer-supplied measurements, though complimentary minor adjustments may be offered at the atelier's discretion.",
        ],
      },
      {
        id: "terms-shipping-delivery",
        number: "05",
        title: "Shipping & Nationwide Delivery",
        paragraphs: [
          "Ready-made orders are typically processed within 1–2 business days, while bespoke tailoring requires dedicated production lead time as indicated on the product or checkout screen. Nationwide delivery timelines vary between Lagos intra-city dispatch and interstate courier routes.",
          "Once dispatched, a tracking number is issued so you can monitor delivery progress via the MAC Track Order page. Ensure an accurate delivery address and reachable phone number are provided to prevent failed courier attempts.",
        ],
      },
      {
        id: "terms-returns-cancellations",
        number: "06",
        title: "Returns, Exchanges & Cancellations",
        paragraphs: [
          "Unworn, unwashed ready-made garments with original tags and packaging intact may be requested for return or size exchange within 7 days of delivery. Custom-tailored pieces and cut fabric yardage are final sale unless they arrive damaged or materially different from your confirmed order.",
          "Order cancellations are accepted without penalty prior to fabric cutting or courier dispatch. Verified refunds for prepaid Paystack transactions are returned to the original payment method within 5–10 business days.",
        ],
      },
      {
        id: "terms-intellectual-property",
        number: "07",
        title: "Intellectual Property",
        paragraphs: [
          "All MAC brand marks, garment silhouettes, editorial lookbooks, product photography, textile descriptions, and storefront interface code are the exclusive intellectual property of Marvelam Apparel & Clothing or its licensors.",
          "You may browse and share links for personal shopping, but you may not reproduce, scrape, resell, or commercially exploit any MAC creative assets or trademarks without prior written consent.",
        ],
      },
      {
        id: "terms-limitation-liability",
        number: "08",
        title: "Limitation of Liability",
        paragraphs: [
          "To the fullest extent permitted under applicable Nigerian law, MAC is not liable for indirect, incidental, or consequential damages arising from courier delays outside our reasonable control, third-party payment gateway downtime, or improper garment care after delivery.",
          "In all cases, MAC's total liability relating to any order shall not exceed the total amount actually paid by you for that specific order.",
        ],
      },
      {
        id: "terms-contact",
        number: "09",
        title: "Contact Information",
        paragraphs: [
          "Questions regarding these Terms & Conditions, order disputes, or bespoke atelier policies may be directed to our client concierge team:",
        ],
        bullets: [
          "Email: concierge@marvelam.com",
          "Order Tracking & Dispatch Support: Available via the MAC Track Order portal",
          "Business Hours: Monday – Saturday, 9:00 AM – 6:00 PM (WAT)",
        ],
      },
    ],
  },
  privacy: {
    key: "privacy",
    path: "/privacy",
    title: "Privacy Policy",
    shortTitle: "Privacy Policy",
    badge: "Data Protection",
    lastUpdated: "December 2026",
    icon: ShieldCheck,
    summary:
      "This policy explains how Marvelam Apparel & Clothing (MAC) collects, uses, secures, and respects your personal data when you browse our collections, authenticate, or complete an order.",
    sections: [
      {
        id: "privacy-information-collected",
        number: "01",
        title: "Information We Collect",
        paragraphs: [
          "When you register an account, browse our catalog, or complete a purchase, we collect only the details necessary to serve you reliably:",
        ],
        bullets: [
          "Account Details: First and last name, email address, phone number, gender preference, and encrypted authentication credentials.",
          "Delivery & Measurement Details: Saved shipping addresses, landmark notes, and any bespoke sizing notes you provide.",
          "Order & Cart History: Selected garments, fabric yardage quantities, order numbers, payment method selection, and fulfillment status.",
        ],
      },
      {
        id: "privacy-how-we-use",
        number: "02",
        title: "How We Use Your Data",
        paragraphs: [
          "MAC uses your personal information strictly to deliver a tailored shopping and fulfillment experience—never to sell your profile to unrelated data brokers:",
        ],
        bullets: [
          "Order Fulfillment: Preparing ready-made items, cutting bespoke fabrics, and coordinating garment quality checks.",
          "Paystack Payment Processing: Initializing secure checkout transactions and verifying payment status.",
          "Delivery Tracking & Support: Sending order confirmations, dispatch updates, and responding to concierge inquiries.",
        ],
      },
      {
        id: "privacy-cookies-storage",
        number: "03",
        title: "Cookies & Local/Session Auth Storage",
        paragraphs: [
          "To keep your shopping cart intact and keep you signed in smoothly across page visits, the MAC storefront uses browser storage keys alongside essential session cookies.",
          "Specifically, authenticated sessions store your access token under the mac_auth_token key (along with companion refresh and user email keys) in localStorage when 'Remember me' is selected, or in sessionStorage for temporary browser-tab sessions. Guest carts use a temporary guest cart identifier until merged upon sign-in, and all auth tokens are purged when you sign out.",
        ],
      },
      {
        id: "privacy-third-parties",
        number: "04",
        title: "Third-Party Logistics & Payment Processors",
        paragraphs: [
          "We share only the minimum required data with vetted partners who help complete your transaction and deliver your parcel:",
        ],
        bullets: [
          "Paystack: Processes card, bank transfer, and USSD payments under PCI-DSS security standards; MAC never stores raw card numbers or CVV codes.",
          "Logistics & Courier Partners: Receive your recipient name, delivery address, and phone number solely to complete doorstep delivery.",
        ],
      },
      {
        id: "privacy-security-retention",
        number: "05",
        title: "Data Security & Retention",
        paragraphs: [
          "All communication between your browser and MAC servers is protected over HTTPS/TLS encryption, with token-based authentication protecting account and order endpoints.",
          "We retain account, invoice, and order records only for as long as your account remains active or as required for accounting, warranty, and Nigerian regulatory compliance.",
        ],
      },
      {
        id: "privacy-your-rights",
        number: "06",
        title: "Your Rights",
        paragraphs: [
          "In alignment with applicable data protection principles (including the Nigeria Data Protection Act), you maintain clear control over your personal information:",
        ],
        bullets: [
          "Access & Portability: Request a summary of the account and order details MAC holds on file for you.",
          "Correction: Update your profile, phone number, or saved delivery addresses anytime from your Account page.",
          "Deletion: Request permanent closure and deletion of your account data, subject to mandatory transaction recordkeeping.",
        ],
      },
      {
        id: "privacy-contact",
        number: "07",
        title: "Contact Information",
        paragraphs: [
          "To exercise any privacy right, ask a security question, or request data deletion, reach out to our privacy and client concierge team:",
        ],
        bullets: [
          "Privacy & Concierge Email: concierge@marvelam.com",
          "Account Self-Service: Manage profile and saved addresses anytime at /account",
          "Response Window: Verified requests are acknowledged within 48 business hours",
        ],
      },
    ],
  },
});

const DOC_TABS = Object.freeze([LEGAL_DOCS.terms, LEGAL_DOCS.privacy]);

const RECOVERY_LINKS = Object.freeze([
  { label: "Back to Sign Up", to: "/signup", icon: ArrowLeft },
  { label: "Return Home", to: "/", icon: Home },
  { label: "About MAC", to: "/about", icon: Info },
]);

// ============================================================================
// SECTION 2: SHARED TABLE-OF-CONTENTS JUMP LIST HELPER
// ============================================================================
// What this does: Renders the section jump buttons once for both the mobile
// horizontal pill bar and the desktop sticky sidebar without duplicating JSX.
// In simple English: One shared index card component that lays out sideways on
// phones and vertically on wide screens.

function SectionJumpLinks({
  sections,
  activeSectionId,
  onJump,
  variant = "sidebar",
}) {
  const isPills = variant === "pills";

  return (
    <nav
      aria-label="Legal document sections"
      className={
        isPills
          ? `flex items-center gap-2 overflow-x-auto pb-1 ${hideScrollbar}`
          : "flex flex-col gap-1"
      }
    >
      {sections.map((section) => {
        const isActive = section.id === activeSectionId;

        return (
          <button
            key={section.id}
            type="button"
            onClick={() => onJump(section.id)}
            className={
              isPills
                ? `shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 font-sans text-xs font-medium whitespace-nowrap transition-colors ${focusRing} ${
                    isActive
                      ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F] font-semibold"
                      : `${theme.chip} bg-[#1A1A1A]`
                  }`
                : `flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-left font-sans text-xs transition-colors ${focusRing} ${
                    isActive
                      ? "border-[#FFB400]/40 bg-[#FFB400]/10 font-semibold text-[#FFB400]"
                      : "border-transparent text-white/65 hover:bg-white/5 hover:text-white"
                  }`
            }
          >
            <span
              className={`font-mono text-[11px] ${
                isActive
                  ? isPills
                    ? "text-[#0F0F0F]/80"
                    : "text-[#FFB400]"
                  : "text-white/40"
              }`}
            >
              {section.number}
            </span>
            <span className={isPills ? "" : "truncate"}>{section.title}</span>
          </button>
        );
      })}
    </nav>
  );
}

// ============================================================================
// SECTION 3: LEGAL PAGE COMPONENT
// ============================================================================
// What this does: Resolves the active legal document from URL pathname or
// defaultDoc prop, synchronizes tab clicks with React Router navigation, and
// renders the breadcrumb, tab bar, TOC jump links, sections, and footer links.
// In simple English: The reading room desk—reads the URL sign on the door,
// opens either Terms or Privacy, and lets visitors jump straight to any clause.

export default function LegalPage({ defaultDoc = "terms" }) {
  const location = useLocation();
  const navigate = useNavigate();

  // Derive active document directly from the URL so direct visits, browser
  // back/forward navigation, and prop defaults never fall out of sync.
  const activeKey =
    location.pathname === "/privacy"
      ? "privacy"
      : location.pathname === "/terms"
        ? "terms"
        : defaultDoc === "privacy"
          ? "privacy"
          : "terms";

  const activeDoc = LEGAL_DOCS[activeKey];
  const DocIcon = activeDoc.icon;

  // Track which section the user last jumped to; fall back automatically to
  // the current document's first section whenever the active document changes.
  const [selectedSectionId, setSelectedSectionId] = useState(
    activeDoc.sections[0].id
  );
  const currentSectionId = activeDoc.sections.some(
    (section) => section.id === selectedSectionId
  )
    ? selectedSectionId
    : activeDoc.sections[0].id;

  // Smoothly scroll to a target section card and highlight it in the TOC.
  const handleJumpToSection = (sectionId) => {
    setSelectedSectionId(sectionId);
    const targetElement = document.getElementById(sectionId);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Switch between /terms and /privacy cleanly via React Router navigation.
  const handleSelectDoc = (doc) => {
    if (doc.key === activeKey) return;
    setSelectedSectionId(doc.sections[0].id);
    navigate(doc.path);
  };

  return (
    <section
      aria-labelledby="legal-page-heading"
      className={`relative w-full overflow-x-hidden font-sans ${theme.page} px-4 py-8 sm:px-6 sm:py-12 lg:py-16`}
    >
      {/* Subtle ambient gold glow contained inside section bounds */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-72 max-w-4xl rounded-full bg-[#FFB400]/8 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* ------------------------------------------------------------------ */}
        {/* SUBSECTION 3A: BREADCRUMB NAVIGATION                               */}
        {/* ------------------------------------------------------------------ */}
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
          <span className="text-white/55">Legal</span>
          <ChevronRight size={13} aria-hidden="true" className="text-white/30" />
          <span className="font-medium text-[#FFB400]">{activeDoc.title}</span>
        </nav>

        {/* ------------------------------------------------------------------ */}
        {/* SUBSECTION 3B: HERO HEADER, LAST UPDATED BADGE & TAB SWITCHER      */}
        {/* ------------------------------------------------------------------ */}
        <header
          className={`rounded-2xl border ${theme.card} p-5 shadow-xl sm:p-8`}
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB400]/35 bg-[#FFB400]/10 px-3 py-1 font-sans text-[11px] font-semibold tracking-[0.18em] text-[#FFB400] uppercase">
                  <DocIcon size={13} aria-hidden="true" />
                  {activeDoc.badge}
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border border-white/15 ${theme.well} px-3 py-1 font-sans text-[11px] font-medium text-white/75`}
                >
                  <Calendar size={12} aria-hidden="true" className="text-[#FFB400]" />
                  Last Updated: {activeDoc.lastUpdated}
                </span>
              </div>

              <h1
                id="legal-page-heading"
                className={`mt-4 font-display text-3xl font-semibold tracking-tight ${theme.heading} sm:text-5xl`}
              >
                {activeDoc.title}
              </h1>

              <p className="mt-3 max-w-2xl font-sans text-sm leading-relaxed text-white/75">
                {activeDoc.summary}
              </p>
            </div>

            {/* Top Tab Switcher: updates URL cleanly between /terms and /privacy */}
            <div
              role="tablist"
              aria-label="Legal documents"
              className={`grid w-full shrink-0 grid-cols-2 gap-1.5 rounded-xl border border-white/15 ${theme.well} p-1.5 sm:w-auto lg:min-w-[330px]`}
            >
              {DOC_TABS.map((doc) => {
                const TabIcon = doc.icon;
                const isSelected = doc.key === activeKey;

                return (
                  <button
                    key={doc.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectDoc(doc)}
                    className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2.5 font-sans text-xs font-semibold transition-all sm:px-4 sm:text-sm ${focusRing} ${
                      isSelected
                        ? "bg-[#FFB400] text-[#0F0F0F] shadow-md shadow-[#FFB400]/20"
                        : "text-white/70 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <TabIcon size={15} aria-hidden="true" className="shrink-0" />
                    <span className="truncate">{doc.shortTitle}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Horizontal Quick-Jump Pills (< lg screens) */}
          <div className="mt-6 border-t border-white/10 pt-4 lg:hidden">
            <p className="mb-2.5 font-sans text-[11px] font-semibold tracking-[0.18em] text-white/50 uppercase">
              Jump to Section
            </p>
            <SectionJumpLinks
              sections={activeDoc.sections}
              activeSectionId={currentSectionId}
              onJump={handleJumpToSection}
              variant="pills"
            />
          </div>
        </header>

        {/* ------------------------------------------------------------------ */}
        {/* SUBSECTION 3C: STICKY DESKTOP TOC + NUMBERED CONTENT CARDS         */}
        {/* ------------------------------------------------------------------ */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Desktop Sticky Table of Contents Sidebar */}
          <aside className="hidden lg:col-span-4 lg:block lg:sticky lg:top-24">
            <div className={`rounded-2xl border ${theme.card} p-5`}>
              <div className="mb-3 flex items-center gap-2 border-b border-white/10 pb-3">
                <FileText size={15} aria-hidden="true" className="text-[#FFB400]" />
                <h2 className="font-sans text-xs font-semibold tracking-[0.18em] text-[#F9FAFB] uppercase">
                  On This Page
                </h2>
              </div>

              <SectionJumpLinks
                sections={activeDoc.sections}
                activeSectionId={currentSectionId}
                onJump={handleJumpToSection}
                variant="sidebar"
              />

              <div
                className={`mt-5 rounded-xl border border-white/15 ${theme.well} p-4`}
              >
                <p className="font-sans text-xs font-semibold text-[#F9FAFB]">
                  Need Personal Assistance?
                </p>
                <p className="mt-1 font-sans text-xs leading-relaxed text-white/60">
                  Our concierge handles order inquiries, tailoring questions, and
                  privacy requests directly.
                </p>
                <a
                  href="mailto:concierge@marvelam.com"
                  className={`mt-3 inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[#FFB400] hover:underline ${focusRing}`}
                >
                  <Mail size={13} aria-hidden="true" />
                  <span>concierge@marvelam.com</span>
                </a>
              </div>
            </div>
          </aside>

          {/* Main Legal Clauses Column */}
          <div className="min-w-0 space-y-4 lg:col-span-8">
            {activeDoc.sections.map((section) => (
              <article
                key={section.id}
                id={section.id}
                className={`scroll-mt-24 rounded-2xl border ${theme.card} p-5 transition-colors hover:border-white/20 sm:p-7`}
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#FFB400]/30 bg-[#FFB400]/10 font-mono text-xs font-semibold text-[#FFB400]`}
                  >
                    {section.number}
                  </span>

                  <div className="min-w-0 flex-1">
                    <h2
                      className={`font-display text-2xl font-semibold tracking-tight ${theme.heading} sm:text-[1.65rem]`}
                    >
                      {section.title}
                    </h2>

                    <div className="mt-3 space-y-3 font-sans text-sm leading-relaxed text-white/75">
                      {section.paragraphs.map((paragraph, index) => (
                        <p key={index} className="break-words">
                          {paragraph}
                        </p>
                      ))}

                      {section.bullets && (
                        <ul className="mt-3 space-y-2 border-t border-white/10 pt-3">
                          {section.bullets.map((bullet, index) => (
                            <li
                              key={index}
                              className="flex items-start gap-2.5 text-sm leading-relaxed text-white/75"
                            >
                              <span
                                aria-hidden="true"
                                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFB400]"
                              />
                              <span className="min-w-0 break-words">{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* SUBSECTION 3D: BOTTOM QUICK RECOVERY LINKS                         */}
        {/* ------------------------------------------------------------------ */}
        <footer
          className={`mt-8 rounded-2xl border ${theme.card} p-5 sm:p-6`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-display text-xl font-semibold text-[#F9FAFB]">
                Continue Exploring Marvelam
              </p>
              <p className="mt-0.5 font-sans text-xs text-white/60">
                Return to registration, browse the flagship store, or learn more
                about our atelier.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              {RECOVERY_LINKS.map((item) => {
                const LinkIcon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 ${theme.well} px-4 py-2.5 font-sans text-xs font-semibold text-white/85 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] ${focusRing}`}
                  >
                    <LinkIcon size={14} aria-hidden="true" />
                    <span>{item.label}</span>
                    <ArrowRight
                      size={13}
                      aria-hidden="true"
                      className="text-white/40"
                    />
                  </Link>
                );
              })}
            </div>
          </div>
        </footer>
      </div>
    </section>
  );
}

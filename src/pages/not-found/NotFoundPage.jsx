// ============================================================================
// FILE: src/pages/not-found/NotFoundPage.jsx
// MODULE: Marvelam Apparel & Clothing (MAC) — Luxury 404 Not Found Page
// ARCHITECTURE: Pure client-side recovery view inside AppLayout (0 API calls)
// ============================================================================

import { Link, useLocation, useNavigate } from "react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  Home,
  Layers,
  Scissors,
  Sparkles,
  Truck,
} from "lucide-react";

import { focusRing, theme } from "../../utils/theme";

// ============================================================================
// SECTION 1: CURATED STORE DESTINATIONS DATA
// ============================================================================
// What this does: Defines the 4 verified recovery destinations shown on the 404
// page as a single data array so cards render uniformly without duplicated JSX.
// In simple English: Like a concierge directory card listing the 4 main rooms
// in the boutique so a lost guest can walk straight to what they need.

const STORE_DESTINATIONS = Object.freeze([
  {
    label: "Ready-Made Collection",
    description: "Tailored silhouettes crafted for effortless elegance",
    to: "/ready-made",
    icon: Scissors,
  },
  {
    label: "Luxury Fabrics",
    description: "Authentic atelier textiles curated by the yard",
    to: "/fabrics",
    icon: Layers,
  },
  {
    label: "New Arrivals",
    description: "Latest seasonal releases from the Marvelam studio",
    to: "/new-arrivals",
    icon: Sparkles,
  },
  {
    label: "Track Order",
    description: "Follow your garment dispatch and delivery live",
    to: "/track",
    icon: Truck,
  },
]);

// ============================================================================
// SECTION 2: NOT FOUND PAGE COMPONENT
// ============================================================================
// What this does: Renders the editorial 404 hero, safely displays the attempted
// URL path, and provides Return Home, Go Back, and 4 quick-link cards.
// In simple English: When a visitor walks through an unlisted doorway, the
// concierge greets them warmly, shows the room number they asked for, and hands
// them clear directions back into the showroom.

export default function NotFoundPage() {
  const location = useLocation();
  const navigate = useNavigate();

  // Safely fall back to "/" if pathname is ever empty; React escapes text
  // automatically so arbitrary URL characters render harmlessly as plain text.
  const attemptedPath = location.pathname || "/";

  // Use SPA history when a prior in-app route exists; otherwise fall back to
  // home so visitors arriving directly on a broken URL never hit a dead button.
  const handleGoBack = () => {
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  return (
    <section
      aria-labelledby="not-found-heading"
      className={`relative w-full overflow-x-hidden font-sans ${theme.page} px-4 py-12 sm:px-6 sm:py-16 lg:py-24`}
    >
      {/* Subtle ambient gold glow contained inside section bounds (no overflow) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-72 max-w-3xl rounded-full bg-[#FFB400]/8 blur-3xl"
      />

      <div
        className={`relative mx-auto max-w-4xl overflow-hidden rounded-2xl border ${theme.card} p-6 shadow-2xl sm:p-10 lg:p-14`}
      >
        {/* Decorative oversized 404 watermark behind the hero header */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-2 select-none text-center font-display text-[8.5rem] leading-none font-bold tracking-tight text-white/[0.03] sm:top-4 sm:text-[13rem]"
        >
          404
        </span>

        {/* ------------------------------------------------------------------ */}
        {/* SUBSECTION 2A: EDITORIAL 404 HERO & ATTEMPTED PATH BADGE           */}
        {/* ------------------------------------------------------------------ */}
        <div className="relative z-10 flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#FFB400]/35 bg-[#FFB400]/10 px-4 py-1 font-sans text-[11px] font-semibold tracking-[0.22em] text-[#FFB400] uppercase">
            Page Not Found
          </span>

          <p className="mt-4 font-display text-6xl leading-none font-semibold tracking-tight text-[#FFB400] sm:text-7xl">
            404
          </p>

          <h1
            id="not-found-heading"
            className={`mt-3 font-display text-3xl font-semibold tracking-tight ${theme.heading} sm:text-5xl`}
          >
            This Piece Isn&apos;t in Our Collection
          </h1>

          <p
            className={`mt-4 max-w-xl font-sans text-sm leading-relaxed ${theme.body} sm:text-base`}
          >
            The page or bespoke garment you requested may have moved to a new
            season, been archived from the atelier, or the link was entered with
            a stray stitch.
          </p>

          {/* Attempted path badge: break-all prevents 375px horizontal overflow */}
          <div
            className={`mt-6 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-white/15 ${theme.well} px-4 py-2 text-xs`}
          >
            <span className={`font-sans font-medium ${theme.muted}`}>
              Requested path:
            </span>
            <code className="break-all font-mono text-white/90">
              {attemptedPath}
            </code>
          </div>

          {/* ---------------------------------------------------------------- */}
          {/* SUBSECTION 2B: PRIMARY & SECONDARY RECOVERY ACTIONS              */}
          {/* ---------------------------------------------------------------- */}
          <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
            <Link
              to="/"
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-7 py-3.5 font-sans text-sm font-semibold text-[#0F0F0F] shadow-md shadow-[#FFB400]/20 transition-all hover:bg-[#ffc333] sm:w-auto ${focusRing}`}
            >
              <Home size={16} aria-hidden="true" />
              Return Home
            </Link>

            <button
              type="button"
              onClick={handleGoBack}
              className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 ${theme.well} px-7 py-3.5 font-sans text-sm font-semibold text-white/85 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] sm:w-auto ${focusRing}`}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Go Back
            </button>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* SUBSECTION 2C: VERIFIED STORE DESTINATION QUICK-LINKS              */}
        {/* ------------------------------------------------------------------ */}
        <div className={`relative z-10 mt-10 border-t ${theme.border} pt-8`}>
          <p
            className={`text-center font-sans text-[11px] font-semibold tracking-[0.2em] ${theme.muted} uppercase`}
          >
            Explore the Atelier
          </p>

          <nav
            aria-label="Store recovery destinations"
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            {STORE_DESTINATIONS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`group flex items-center justify-between gap-3 rounded-xl border border-white/15 ${theme.well} p-4 text-left transition-all hover:border-[#FFB400]/60 hover:bg-[#1F1F1F] ${focusRing}`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#FFB400]/25 bg-[#FFB400]/10 text-[#FFB400] transition-colors group-hover:bg-[#FFB400] group-hover:text-[#0F0F0F]">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-sans text-sm font-semibold text-[#F9FAFB] transition-colors group-hover:text-[#FFB400]">
                        {item.label}
                      </p>
                      <p className={`truncate font-sans text-xs ${theme.muted}`}>
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <ArrowUpRight
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FFB400]"
                  />
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </section>
  );
}

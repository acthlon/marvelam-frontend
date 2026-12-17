import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  Camera,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LayoutGrid,
  Loader2,
  LogOut,
  Scissors,
} from "lucide-react";
import formatNaira from "../../utils/formatNaira";
import { focusRing } from "../../utils/theme";
import { NAV_ITEMS } from "./accountUtils";

// ============================================================================
// SECTION 1: PERSONAL ATELIER TAILOR CONCIERGE CARD
// ============================================================================
// What this does: Renders the luxury bespoke tailoring support CTA card.
// In simple English: Think of this like a concierge bell card at a hotel — on wide
// desktop screens it sits beside the reception desk (left sidebar), while on mobile
// screens it moves to the exit lobby at the bottom so it never blocks the doorway.

export function AtelierConciergeCard() {
  return (
    <div className="rounded-2xl border border-[#FFB400]/20 bg-gradient-to-b from-[#1C180E] to-[#151515] p-5 shadow-lg">
      <div className="flex items-center gap-2 font-display text-base font-semibold text-[#FFB400]">
        <Scissors size={16} />
        <span>Personal Atelier Tailor</span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-white/60">
        Need bespoke fitting adjustments or advice on premium fabric selections for your next
        occasion?
      </p>
      <Link
        to="/support"
        className={`mt-3.5 inline-flex items-center gap-2 rounded-lg bg-[#FFB400] px-3.5 py-2 text-xs font-semibold text-[#0F0F0F] shadow-sm transition-all hover:scale-[1.02] hover:bg-[#FFB400]/90 ${focusRing}`}
      >
        <span>Contact Atelier Concierge</span>
        <ExternalLink size={12} />
      </Link>
    </div>
  );
}

// ============================================================================
// SECTION 2: ACCOUNT SIDEBAR & STATIC MOBILE DROPDOWN MENU
// ============================================================================
// What this does: Displays the member's identity summary card and a clearly labeled,
// static dropdown menu on mobile (< 1024px) or a full vertical list on desktop (>= 1024px).
// In simple English: Acts like a permanent "Account Menu" drawer handle under your ID card —
// its label never changes, and tapping any option inside closes the drawer and glides
// straight down to where your chosen page begins.

export default function AccountSidebar({
  personalInfo,
  isHydrating,
  orderTotal,
  addressCount,
  walletBalance = null,
  activeTab,
  onSelectTab,
  onDropdownNavigate,
  onAvatarChange,
  onLogout,
}) {
  // Stores which activeTab opened the mobile dropdown; automatically resets to closed
  // in O(1) when activeTab changes without extra useEffect state synchronization.
  const [openForTab, setOpenForTab] = useState(null);
  const mobileNavRef = useRef(null);

  const isMobileMenuOpen = openForTab === activeTab;

  // Close mobile dropdown when tapping outside the menu container or pressing Escape
  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const handlePointerOutside = (event) => {
      if (mobileNavRef.current && !mobileNavRef.current.contains(event.target)) {
        setOpenForTab(null);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpenForTab(null);
      }
    };

    document.addEventListener("mousedown", handlePointerOutside);
    document.addEventListener("touchstart", handlePointerOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerOutside);
      document.removeEventListener("touchstart", handlePointerOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileMenuOpen]);

  const fullName = `${personalInfo.firstName} ${personalInfo.lastName}`.trim();
  const userInitials = (
    `${personalInfo.firstName?.[0] || ""}${personalInfo.lastName?.[0] || ""}` ||
    personalInfo.email?.[0] ||
    "M"
  ).toUpperCase();

  const closeMobileMenu = () => setOpenForTab(null);

  // Handles mobile vs desktop click: closes mobile dropdown and triggers downward scroll on mobile
  const handleMenuOptionSelect = (tabId) => {
    const isMobileViewport =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1023px)").matches;
    const shouldScrollMobile = isMobileMenuOpen || isMobileViewport;
    closeMobileMenu();
    if (shouldScrollMobile && onDropdownNavigate) {
      onDropdownNavigate(tabId);
    } else {
      onSelectTab(tabId);
    }
  };

  return (
    <aside className="w-full shrink-0 lg:w-72">
      <div className="space-y-6 lg:sticky lg:top-28">
        {/* Identity Card */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#151515] shadow-lg shadow-black/40">
          <div className="h-16 border-b border-[#FFB400]/20 bg-gradient-to-r from-[#FFB400]/20 via-[#FFB400]/40 to-[#FFB400]/10" />

          <div className="relative px-6 pb-6 pt-0">
            {/* Avatar with Camera Overlay */}
            <div className="relative -mt-10 mb-4 inline-block">
              {personalInfo.avatarUrl ? (
                <img
                  src={personalInfo.avatarUrl}
                  alt={fullName || "Client avatar"}
                  className="h-20 w-20 rounded-full border-4 border-[#151515] object-cover shadow-md"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#151515] bg-[#FFB400]/15 font-display text-2xl font-bold text-[#FFB400] shadow-md">
                  {isHydrating ? <Loader2 size={20} className="animate-spin" /> : userInitials}
                </div>
              )}

              <label
                htmlFor="avatar-upload"
                className="absolute bottom-0 right-0 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#FFB400] text-[#0F0F0F] shadow transition-transform hover:scale-110 active:scale-95"
                title="Upload profile photo"
              >
                <Camera size={13} className="stroke-[2.5]" />
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={onAvatarChange}
                />
              </label>
            </div>

            {/* Customer Name & Email */}
            {isHydrating ? (
              <div className="space-y-2">
                <div className="h-6 w-40 animate-pulse rounded bg-white/10" />
                <div className="h-3.5 w-48 animate-pulse rounded bg-white/5" />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <h2 className="truncate font-display text-xl font-bold leading-tight text-white">
                    {fullName || "Marvelam Member"}
                  </h2>
                </div>
                <p className="mt-1 truncate font-sans text-xs text-white/50">
                  {personalInfo.email || "—"}
                </p>
              </>
            )}

            {/* Real Account Overview Box */}
            <div className="mt-4 rounded-xl border border-white/5 bg-[#1C1C1C] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-white/70">Total Orders</span>
                <span className="font-semibold text-[#FFB400]">
                  {isHydrating ? "—" : orderTotal}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-white/5 pt-2 text-xs">
                <span className="font-medium text-white/70">Saved Addresses</span>
                <span className="font-semibold text-white">
                  {isHydrating ? "—" : addressCount}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleMenuOptionSelect("wallet")}
                className="mt-2 flex w-full cursor-pointer items-center justify-between border-t border-white/5 pt-2 text-xs transition-colors hover:text-[#FFB400]"
              >
                <span className="font-medium text-white/70">Wallet Balance</span>
                <span className="font-semibold text-[#FFB400]">
                  {isHydrating || walletBalance === null
                    ? "—"
                    : formatNaira(walletBalance)}
                </span>
              </button>
            </div>
          </div>

          {/* Responsive Tab Navigation: Static Dropdown Trigger on Mobile (< lg), Full List on Desktop (>= lg) */}
          <nav
            ref={mobileNavRef}
            aria-label="Account Tabs"
            className="border-t border-white/10 px-3 py-3"
          >
            {/* Mobile-Only Static Dropdown Trigger — never mutates its label when options change */}
            <button
              type="button"
              onClick={() => setOpenForTab(isMobileMenuOpen ? null : activeTab)}
              aria-expanded={isMobileMenuOpen}
              aria-controls="account-sidebar-nav-list"
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-all lg:hidden ${focusRing} ${
                isMobileMenuOpen
                  ? "border-[#FFB400]/50 bg-[#1F1B12] text-white"
                  : "border-white/15 bg-[#1C1C1C] text-white/85 hover:border-white/30"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <LayoutGrid size={16} className="text-[#FFB400]" />
                <span>Account Menu</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/70">
                <span>{isMobileMenuOpen ? "Close" : "Select"}</span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-200 ${
                    isMobileMenuOpen ? "rotate-180 text-[#FFB400]" : "text-white/70"
                  }`}
                />
              </span>
            </button>

            <ul
              id="account-sidebar-nav-list"
              className={`${
                isMobileMenuOpen
                  ? "mt-2 block border-t border-white/10 pt-2"
                  : "hidden"
              } space-y-1 lg:mt-0 lg:block lg:border-0 lg:pt-0`}
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                if (item.link) {
                  return (
                    <li key={item.id}>
                      <Link
                        to={item.link}
                        onClick={(e) => {
                          const isMobileViewport =
                            typeof window !== "undefined" &&
                            window.matchMedia("(max-width: 1023px)").matches;
                          if ((isMobileMenuOpen || isMobileViewport) && onDropdownNavigate) {
                            e.preventDefault();
                            closeMobileMenu();
                            onDropdownNavigate(item.id);
                            return;
                          }
                          closeMobileMenu();
                        }}
                        className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${focusRing} ${
                          isActive
                            ? "bg-[#FFB400]/15 font-semibold text-[#FFB400]"
                            : "text-white/70 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon
                            size={17}
                            className={
                              isActive
                                ? "text-[#FFB400]"
                                : "text-neutral-400 transition-colors group-hover:text-[#FFB400]"
                            }
                          />
                          <span>{item.label}</span>
                        </div>
                        {isActive ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#FFB400]" />
                        ) : (
                          <ChevronRight size={14} className="opacity-40" />
                        )}
                      </Link>
                    </li>
                  );
                }

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleMenuOptionSelect(item.id)}
                      className={`group flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${focusRing} ${
                        isActive
                          ? "bg-[#FFB400]/15 font-semibold text-[#FFB400]"
                          : "text-white/70 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon
                          size={17}
                          className={
                            isActive
                              ? "text-[#FFB400]"
                              : "text-neutral-400 transition-colors group-hover:text-[#FFB400]"
                          }
                        />
                        <span>{item.label}</span>
                      </div>

                      {item.badge ? (
                        <span className="rounded-full bg-[#FFB400]/20 px-2 py-0.5 text-[10px] font-bold text-[#FFB400]">
                          {item.badge}
                        </span>
                      ) : (
                        isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#FFB400]" />
                      )}
                    </button>
                  </li>
                );
              })}

              {/* Sign Out Button (inside dropdown on mobile, bottom of list on desktop) */}
              <li className="pt-2">
                <button
                  type="button"
                  onClick={(e) => {
                    closeMobileMenu();
                    onLogout(e);
                  }}
                  className={`group flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-500 transition-colors hover:bg-red-500/10 ${focusRing}`}
                >
                  <LogOut
                    size={17}
                    className="transition-transform group-hover:-translate-x-0.5"
                  />
                  <span>Sign Out</span>
                </button>
              </li>
            </ul>
          </nav>
        </div>

        {/* Desktop-Only Master Stylist Concierge Box (moves to page bottom on mobile) */}
        <div className="hidden lg:block">
          <AtelierConciergeCard />
        </div>
      </div>
    </aside>
  );
}

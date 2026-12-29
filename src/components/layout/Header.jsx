import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import {
  Search,
  User,
  Heart,
  ShoppingBag,
  Menu,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useCart } from "../cart/CartContext"
import apiClient, {
  ENDPOINTS,
  getAdminUrl,
  getIsAdmin,
  hasAdminFlag,
  isAuthenticated,
  setAdminStatus,
} from "../../utils/client"
import logo from "../../assets/logo.png"

const NAV_LINKS = [
  { label: "Home", path: "/" },
  { label: "Ready-Made Collection", path: "/ready-made", caret: true },
  { label: "Fabrics", path: "/fabrics", caret: true },
  { label: "New Arrivals", path: "/new-arrivals" },
  // { label: "Best Sellers", path: "/products" },
  // { label: "Sale", path: "/products", sale: true },
  { label: "Track Order", path: "/track", highlight: true },
  { label: "About Us", path: "/about" },
];

const TICKER_ANNOUNCEMENTS = [
  "✨ Free Nationwide Shipping on orders above ₦100,000",
  "📦 Real-Time Order Tracking is Live — Track your package easily!",
  "🧵 Complimentary Luxury Fabric Swatches available upon request",
  "🎁 Join the Marvelam VIP Club — Get 10% Off your first order (Code: MARVELAMVIP10)",
  "🚚 Express Nationwide & International Delivery Available",
];

export default function Header({ searchQuery = "", setSearchQuery }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [tickerIndex, setTickerIndex] = useState(0);
  const [tickerPaused, setTickerPaused] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { cartCount } = useCart();
  const [, setAuthTick] = useState(0);
  const authed = isAuthenticated();
  const isAdmin = getIsAdmin();
  const adminUrl = getAdminUrl();

  useEffect(() => {
    const syncAuth = () => setAuthTick((t) => t + 1);
    window.addEventListener("auth:session-expired", syncAuth);
    window.addEventListener("auth:session-updated", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("auth:session-expired", syncAuth);
      window.removeEventListener("auth:session-updated", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  // Hydrate is_admin if a staff user logs in directly onto a non-home route (e.g. /account)
  useEffect(() => {
    if (!authed || hasAdminFlag() || location.pathname === "/") return;
    let cancelled = false;
    apiClient
      .get(ENDPOINTS.HOME)
      .then((res) => {
        if (!cancelled) {
          setAdminStatus(Boolean(res.data?.is_admin), res.data?.admin_url);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authed, location.pathname]);

  // True only when on the homepage AND the hash is #categories
  const isAllCategoriesActive =
    location.pathname === "/" && location.hash === "#categories";

  const isLinkActive = (path) => {
    // If the category section is active, remove active underline from "Home"
    if (path === "/") {
      return location.pathname === "/" && location.hash !== "#categories";
    }
    return location.pathname.startsWith(path);
  };

  useEffect(() => {
    if (tickerPaused) return;
    const timer = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % TICKER_ANNOUNCEMENTS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [tickerPaused]);

  const handleNextTicker = () => {
    setTickerIndex((prev) => (prev + 1) % TICKER_ANNOUNCEMENTS.length);
  };

  const handlePrevTicker = () => {
    setTickerIndex(
      (prev) =>
        (prev - 1 + TICKER_ANNOUNCEMENTS.length) % TICKER_ANNOUNCEMENTS.length,
    );
  };

  const handleAllCategoriesClick = (e) => {
    e.preventDefault();

    if (location.pathname === "/") {
      // 1. Update hash so the yellow line stays under All Categories
      window.history.pushState(null, "", "#categories");

      const categorySection = document.getElementById("categories");
      if (categorySection) {
        // Measure the EXACT height of your sticky header dynamically + 25px breathing room
        const header = document.querySelector("header");
        const headerHeight = header ? header.offsetHeight : 175;
        const totalOffset = headerHeight + 130;

        const targetPosition =
          categorySection.getBoundingClientRect().top +
          window.pageYOffset -
          totalOffset;

        // Check if user is already at the category section
        const isAlreadyAtSection =
          Math.abs(window.pageYOffset - targetPosition) < 30;

        if (isAlreadyAtSection) {
          // 🔁 Nudge up by 50px, then glide right back down for that click bounce animation!
          window.scrollBy({ top: -50, behavior: "smooth" });
          setTimeout(() => {
            window.scrollTo({
              top: targetPosition,
              behavior: "smooth",
            });
          }, 150);
        } else {
          // If at the top or bottom of the page, glide directly to it
          window.scrollTo({
            top: targetPosition,
            behavior: "smooth",
          });
        }
      }
    } else {
      // 2. If coming from another page (like /ready-made), go to home with #categories
      navigate("/#categories");
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md transition-all duration-300 ${"border-white/10 bg-[#0F0F0F]/95 text-white"}`}
    >
      {/* Upgraded Sliding Notification Ticker Bar */}
      <div
        onMouseEnter={() => setTickerPaused(true)}
        onMouseLeave={() => setTickerPaused(false)}
        className={`flex items-center justify-between px-4 py-2 text-[11px] sm:px-8 transition-colors duration-300 border-b ${"bg-[#0A0A0A] text-white/80 border-white/5"}`}
      >
        {/* Left Side: Sliding Ticker Message with Navigation Chevrons */}
        <div className="flex items-center gap-2 overflow-hidden flex-1 max-w-2xl">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handlePrevTicker}
              aria-label="Previous announcement"
              className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-black/10 transition-colors"
            >
              <ChevronLeft size={13} className="text-[#FFB400]" />
            </button>
            <button
              type="button"
              onClick={handleNextTicker}
              aria-label="Next announcement"
              className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-black/10 transition-colors"
            >
              <ChevronRight size={13} className="text-[#FFB400]" />
            </button>
          </div>

          <div className="relative overflow-hidden h-5 flex items-center flex-1">
            <p
              key={tickerIndex}
              className="font-sans font-semibold text-[11px] text-[#FFB400] tracking-wide line-clamp-1 animate-in fade-in slide-in-from-bottom-1 duration-300"
            >
              {TICKER_ANNOUNCEMENTS[tickerIndex]}
            </p>
          </div>
        </div>

        {/* Right Side: Quick Links */}
        <nav className="hidden md:flex items-center gap-5 font-sans font-medium text-[11px] shrink-0">
          <Link
            to="/support?tab=stores"
            className="hover:text-[#FFB400] transition-colors"
          >
            Store Locator
          </Link>
          <Link to="/track" className="hover:text-[#FFB400] transition-colors">
            Track Order
          </Link>
          <Link
            to="/support?tab=faq"
            className="hover:text-[#FFB400] transition-colors"
          >
            Help &amp; Support
          </Link>
        </nav>
      </div>

      {/* Main Header Container */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
        <button
          type="button"
          className={`lg:hidden ${"text-white"}`}
          aria-label="Open menu"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <Menu size={24} />
        </button>

        {/* Brand Logo */}
        <Link
          to="/"
          aria-label="Marvelam Apparel & Clothing Home" 
          className="flex shrink-0 items-center"      
        >
          <img
            src={logo}
            alt="Marvelam Apparel & Clothing"          
            decoding="async"                           
            className="h-12 w-auto object-contain sm:h-14" 
          />
        </Link>

        {/* Desktop Search Input */}
        <div className="relative hidden flex-1 max-w-xl md:block">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
            placeholder="Search dresses, fabrics, abayas..."
            className={`w-full rounded-full border py-2.5 pl-5 pr-11 font-sans text-sm transition-all duration-300 focus:border-[#FFB400] focus:outline-none ${"border-white/15 bg-[#1A1A1A] text-white placeholder:text-white/40"}`}
          />
          <button
            type="button"
            aria-label="Search"
            className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#FFB400] text-[#0F0F0F] transition-transform duration-150 hover:scale-105 shadow-sm"
          >
            <Search size={15} />
          </button>
        </div>

        {/* Header Right Action Icons + Live Cart Icon */}
        <div className="flex items-center gap-4 sm:gap-6 font-sans text-xs">
          {isAdmin && (
            <a
              href={adminUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden flex-col items-center gap-1 font-semibold text-[#FFB400] transition-colors hover:text-[#e09e00] sm:flex"
            >
              <ShieldCheck size={20} />
              <span>Admin</span>
            </a>
          )}

          <Link
            to={authed ? "/account" : "/login"}
            className="hidden flex-col items-center gap-1 sm:flex text-white hover:text-[#FFB400] transition-colors"
          >
            <User size={20} />
            {authed ? "Account" : "Signin/Signup"}
          </Link>

          <Link
            to="/catalog"
            className={`hidden flex-col items-center gap-1 sm:flex hover:text-[#FFB400] ${"text-white"}`}
          >
            <Heart size={20} />
            Wishlist
          </Link>

          {/* Interactive Live Shopping Bag Button */}
          <button
            type="button"
            onClick={() => navigate("/cart")}
            className={`relative flex flex-col items-center gap-1 hover:text-[#FFB400] ${"text-white"}`}
            aria-label="Open Shopping Bag"
          >
            <ShoppingBag size={20} />
            {cartCount > 0 && (
              <span className="absolute -right-2 -top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#FFB400] text-[9px] font-bold text-[#0F0F0F] shadow-sm">
                {cartCount}
              </span>
            )}
            Cart
          </button>
        </div>
      </div>

      {/* Navigation Bar */}
      <nav
        className={`hidden border-t lg:block transition-colors duration-300 ${"border-white/10"}`}
      >
        <ul className="mx-auto flex max-w-7xl items-center justify-center gap-8 px-8 py-3 font-sans text-sm">
          <li>
            <button
              type="button"
              onClick={handleAllCategoriesClick}
              className={`flex items-center gap-1.5 transition-colors duration-150 ${isAllCategoriesActive
                ? "border-b-2 border-[#FFB400] pb-3 -mb-3 font-semibold text-[#FFB400]"
                : "text-white/85 hover:text-[#FFB400]"
                }`}
            >
              All Categories
            </button>
          </li>
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(link.path);
            return (
              <li key={link.label}>
                <Link
                  to={link.path}
                  className={`flex items-center gap-1 transition-colors duration-150 ${active
                    ? "border-b-2 border-[#FFB400] pb-3 -mb-3 font-semibold text-[#FFB400]"
                    : link.highlight
                      ? "text-[#FFB400] hover:text-[#e09e00] font-medium"
                      : link.sale
                        ? "text-red-500 hover:text-red-400"
                        : "text-white/75 hover:text-[#FFB400]"
                    }`}
                >
                  {link.label}
                  {link.caret}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Mobile Drawer Menu */}
      {menuOpen && (
        <nav
          className={`border-t px-4 py-4 lg:hidden transition-colors duration-300 ${"border-white/10 bg-[#0F0F0F]"}`}
        >
          <div className="relative mb-4">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
              placeholder="Search dresses, fabrics, abayas..."
              className={`w-full rounded-full border py-2.5 pl-5 pr-11 font-sans text-sm focus:border-[#FFB400] focus:outline-none ${"border-white/15 bg-[#1A1A1A] text-white placeholder:text-white/40"}`}
            />
            <Search
              size={15}
              className={`absolute right-4 top-1/2 -translate-y-1/2 ${"text-white/50"}`}
            />
          </div>
          <ul className="flex flex-col gap-3 font-sans text-sm">
            {NAV_LINKS.map((link) => {
              const active = isLinkActive(link.path);
              return (
                <li key={link.label}>
                  <Link
                    to={link.path}
                    onClick={() => setMenuOpen(false)}
                    className={
                      active
                        ? "font-semibold text-[#FFB400] flex items-center justify-between"
                        : link.highlight
                          ? "font-medium text-[#FFB400]"
                          : link.sale
                            ? "text-red-500"
                            : "text-white/80"
                    }
                  >
                    <span>{link.label}</span>
                    {active && (
                      <span className="text-[10px] uppercase font-bold text-[#FFB400]">
                        &bull;
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
            <li className="border-t border-white/10 pt-3">
              <Link
                to={authed ? "/account" : "/login"}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 font-medium text-white/85 hover:text-[#FFB400]"
              >
                <User size={16} className="text-[#FFB400]" />
                <span>{authed ? "My Account" : "Signin / Signup"}</span>
              </Link>
            </li>
            {isAdmin && (
              <li>
                <a
                  href={adminUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 font-semibold text-[#FFB400] hover:text-[#e09e00]"
                >
                  <ShieldCheck size={16} />
                  <span>Admin Dashboard</span>
                </a>
              </li>
            )}
          </ul>
        </nav>
      )}
    </header>
  );
}

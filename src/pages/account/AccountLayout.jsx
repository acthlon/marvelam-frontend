
// ARCHITECTURE: Mounts once across /account and /account/orders, fetches user
//               profile, addresses, and order summary once in RAM, and shares
//               them via React Router <Outlet context={...} />.


import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { AlertCircle, CheckCircle2, ChevronRight, RefreshCw } from "lucide-react";

import AccountHeroHeader from "../../components/account/AccountHeroHeader";
import AccountSidebar, {
  AtelierConciergeCard,
} from "../../components/account/AccountSidebar";
import {
  createEmptyProfile,
  extractDrfErrors,
  mapProfileFromApi,
  MAX_AVATAR_BYTES,
  NAV_ITEMS,
} from "../../components/account/accountUtils";
import apiClient, {
  ENDPOINTS,
  getUserId,
  isAuthenticated,
  logout,
} from "../../utils/client";
import { focusRing, theme } from "../../utils/theme";


// SECTION 1: ROUTE TAB CONSTANTS

// What this does: Maps /account?tab=... query keys and /account/orders to labels.
// In simple English: Tells the breadcrumb and sidebar which room inside the account area is active.

const VALID_TABS = new Set([
  "wallet",
  "profile",
  "measurements",
  "addresses",
  "security",
  "preferences",
]);

const TAB_LABELS = {
  orders: "Order History",
  wallet: "My Wallet",
  profile: "Personal Profile",
  measurements: "Bespoke Measurements",
  addresses: "Saved Addresses",
  security: "Account Security",
  preferences: "Preferences",
};


// SECTION 2: SHARED ACCOUNT LAYOUT COMPONENT

// What this does: Acts as the single parent layout for /account and /account/orders.
// In simple English: Like one reception desk for the whole account wing — checks your ID once
// and stays open in RAM while you walk between Personal Details and Order History.

export default function AccountLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const toastTimerRef = useRef(null);
  const previewBlobUrlRef = useRef(null);
  const mobilePillsAnchorRef = useRef(null);
  const pendingMobileScrollRef = useRef(false);
  const [mobileScrollNonce, setMobileScrollNonce] = useState(0);

  const isOrdersRoute = location.pathname.startsWith("/account/orders");

  const storedEmail =
    localStorage.getItem("mac_user_email") ||
    sessionStorage.getItem("mac_user_email") ||
    "";

  const userId = getUserId();
  const authenticated = isAuthenticated() && Boolean(userId);

  // 1. Auth gate (preserves full pathname + search string so /account/orders?page=2 restores cleanly)
  useEffect(() => {
    if (!authenticated) {
      navigate("/login", {
        state: {
          from: `${location.pathname}${location.search}`,
          infoMsg: "Please sign in to access your account.",
        },
        replace: true,
      });
    }
  }, [authenticated, navigate, location.pathname, location.search]);

  const activeTab = useMemo(() => {
    if (isOrdersRoute) return "orders";
    try {
      const tab = new URLSearchParams(location.search).get("tab");
      return VALID_TABS.has(tab) ? tab : "profile";
    } catch {
      return "profile";
    }
  }, [isOrdersRoute, location.search]);

  const setActiveTab = useCallback(
    (tabId, { skipScrollReset = false } = {}) => {
      const navState = skipScrollReset ? { skipScrollReset: true } : undefined;
      if (tabId === "orders") {
        navigate("/account/orders", { state: navState });
        return;
      }
      navigate(
        { pathname: "/account", search: `?tab=${encodeURIComponent(tabId)}` },
        { replace: !isOrdersRoute, state: navState }
      );
    },
    [isOrdersRoute, navigate]
  );

  // Triggered when a mobile user chooses any section from the top Account Menu dropdown:
  // switches section without jumping to y=0, then scrolls smoothly to where the page starts.
  const handleMobileDropdownNavigate = useCallback(
    (tabId) => {
      pendingMobileScrollRef.current = true;
      setMobileScrollNonce((n) => n + 1);
      setActiveTab(tabId, { skipScrollReset: true });
    },
    [setActiveTab]
  );

  useEffect(() => {
    const pillList = mobilePillsAnchorRef.current;
    const isMobileViewport =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1023px)").matches;

    if (isMobileViewport && pillList) {
      const activePill = pillList.querySelector('[data-active="true"]');
      if (activePill) {
        const targetLeft =
          activePill.offsetLeft - pillList.clientWidth / 2 + activePill.clientWidth / 2;
        pillList.scrollTo({
          left: Math.max(0, targetLeft),
          behavior: "smooth",
        });
      }
    }

    if (!pendingMobileScrollRef.current) return;
    pendingMobileScrollRef.current = false;

    let innerRaf = 0;
    const outerRaf = requestAnimationFrame(() => {
      innerRaf = requestAnimationFrame(() => {
        const target = mobilePillsAnchorRef.current;
        if (!target) return;
        const headerHeight =
          document.querySelector("header")?.getBoundingClientRect().height || 0;
        const targetTop = Math.max(
          0,
          window.scrollY + target.getBoundingClientRect().top - headerHeight - 16
        );
        window.scrollTo({ top: targetTop, behavior: "smooth" });
      });
    });

    return () => {
      cancelAnimationFrame(outerRaf);
      if (innerRaf) cancelAnimationFrame(innerRaf);
    };
  }, [activeTab, mobileScrollNonce]);

  // 2. Shared hydrated state kept alive in RAM across /account and /account/orders
  const [isHydrating, setIsHydrating] = useState(authenticated);
  const [loadError, setLoadError] = useState("");
  const [toastMessage, setToastMessage] = useState(null);

  const [personalInfo, setPersonalInfo] = useState(() =>
    createEmptyProfile(storedEmail)
  );
  const [savedPersonalInfo, setSavedPersonalInfo] = useState(() =>
    createEmptyProfile(storedEmail)
  );
  const [avatarFile, setAvatarFile] = useState(null);
  const [profileError, setProfileError] = useState("");
  const [addresses, setAddresses] = useState([]);
  const [orderStats, setOrderStats] = useState({
    total: 0,
    completed: 0,
    inTransit: 0,
  });
  const [walletBalance, setWalletBalance] = useState(null);

  const showToast = useCallback((text, type = "success") => {
    setToastMessage({ text, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (previewBlobUrlRef.current) URL.revokeObjectURL(previewBlobUrlRef.current);
    };
  }, []);

 
  // SECTION 3: ONE-TIME PARALLEL BACKEND HYDRATION (O(1) PER ACCOUNT SESSION)
 
  // What this does: Fetches user profile, addresses, and order count in parallel on mount.
  // In simple English: Pulls all three identity folders once when you enter your account area.

  const fetchAddressesFromBackend = useCallback(async () => {
    try {
      const res = await apiClient.get(ENDPOINTS.CHECKOUT);
      return Array.isArray(res?.data?.delivery_address)
        ? res.data.delivery_address
        : [];
    } catch (err) {
      if (err?.response?.status === 500 || err?.response?.status === 404) {
        await apiClient.get(ENDPOINTS.CART);
        const retryRes = await apiClient.get(ENDPOINTS.CHECKOUT);
        return Array.isArray(retryRes?.data?.delivery_address)
          ? retryRes.data.delivery_address
          : [];
      }
      throw err;
    }
  }, []);

  const hydrateAccountData = useCallback(async () => {
    const activeUserId = getUserId();
    if (!isAuthenticated() || !activeUserId) return;

    const [profileRes, addressesRes, ordersRes, walletRes] = await Promise.allSettled([
      apiClient.get(ENDPOINTS.USER_PROFILE(activeUserId)),
      fetchAddressesFromBackend(),
      apiClient.get(ENDPOINTS.ORDERS),
      apiClient.get(ENDPOINTS.WALLET),
    ]);

    let failedCount = 0;
    let resolvedError = "";

    if (profileRes.status === "fulfilled") {
      const hydrated = mapProfileFromApi(profileRes.value?.data || {}, storedEmail);
      setPersonalInfo(hydrated);
      setSavedPersonalInfo(hydrated);
      if (hydrated.email) {
        const storage = localStorage.getItem("mac_auth_token")
          ? localStorage
          : sessionStorage;
        storage.setItem("mac_user_email", hydrated.email);
      }
    } else {
      failedCount += 1;
      resolvedError = extractDrfErrors(
        profileRes.reason,
        "Unable to load your profile details."
      ).generalError;
    }

    if (addressesRes.status === "fulfilled") {
      setAddresses(addressesRes.value);
    } else {
      failedCount += 1;
    }

    if (ordersRes.status === "fulfilled") {
      const data = ordersRes.value?.data;
      const results = Array.isArray(data?.results)
        ? data.results
        : Array.isArray(data)
          ? data
          : [];
      const total = data?.count ?? results.length;
      const completed = results.filter(
        (o) =>
          String(o.order_status || "").toUpperCase() === "COMPLETED" ||
          String(o.delivery_status || "").toUpperCase() === "DELIVERED"
      ).length;
      const inTransit = results.filter((o) =>
        ["WAITING TO BE SHIPPED", "SHIPPED", "OUT_FOR_DELIVERY"].includes(
          String(o.delivery_status || "").toUpperCase()
        )
      ).length;

      setOrderStats({ total, completed, inTransit });
    } else {
      failedCount += 1;
    }

    if (walletRes.status === "fulfilled") {
      const walletPayload = walletRes.value?.data?.data || walletRes.value?.data || {};
      setWalletBalance(Math.max(0, parseFloat(walletPayload.balance) || 0));
    }

    if (failedCount === 3 && !resolvedError) {
      resolvedError = "Unable to connect to your account right now. Please try again.";
    }

    setLoadError(resolvedError);
    setIsHydrating(false);
  }, [fetchAddressesFromBackend, storedEmail]);

  const handleRetryHydration = useCallback(() => {
    setIsHydrating(true);
    setLoadError("");
    hydrateAccountData();
  }, [hydrateAccountData]);

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    (async () => {
      if (active) await hydrateAccountData();
    })();
    return () => {
      active = false;
    };
  }, [authenticated, hydrateAccountData]);

 
  // SECTION 4: CROSS-ROUTE ACCOUNT HANDLERS
 
  const handleLogout = useCallback(
    async (e) => {
      e?.preventDefault();
      try {
        await logout();
      } catch {
        // Local purge is guaranteed in client.js
      } finally {
        navigate("/login");
      }
    },
    [navigate]
  );

  const handleClearAvatarPreview = useCallback(() => {
    if (previewBlobUrlRef.current) {
      URL.revokeObjectURL(previewBlobUrlRef.current);
      previewBlobUrlRef.current = null;
    }
    setAvatarFile(null);
  }, []);

  const handleAvatarChange = useCallback(
    (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (file.size > MAX_AVATAR_BYTES) {
        const msg = "Profile image must not exceed 5MB.";
        setProfileError(msg);
        showToast(msg, "error");
        setActiveTab("profile");
        e.target.value = "";
        return;
      }

      if (previewBlobUrlRef.current) URL.revokeObjectURL(previewBlobUrlRef.current);
      const previewUrl = URL.createObjectURL(file);
      previewBlobUrlRef.current = previewUrl;

      setAvatarFile(file);
      setPersonalInfo((prev) => ({ ...prev, avatarUrl: previewUrl }));
      setProfileError("");
      if (activeTab !== "profile") setActiveTab("profile");
      showToast("Photo selected. Click Save Changes to upload.");
    },
    [activeTab, setActiveTab, showToast]
  );

  const handleProfileSaved = useCallback((updatedProfile) => {
    setPersonalInfo(updatedProfile);
    setSavedPersonalInfo(updatedProfile);
    if (updatedProfile.email) {
      const storage = localStorage.getItem("mac_auth_token")
        ? localStorage
        : sessionStorage;
      storage.setItem("mac_user_email", updatedProfile.email);
    }
  }, []);

  const handleRefreshAddresses = useCallback(async () => {
    const latest = await fetchAddressesFromBackend();
    setAddresses(latest);
  }, [fetchAddressesFromBackend]);

  const handleSyncOrderTotal = useCallback((nextTotal) => {
    if (typeof nextTotal === "number" && Number.isFinite(nextTotal)) {
      setOrderStats((prev) =>
        prev.total === nextTotal ? prev : { ...prev, total: nextTotal }
      );
    }
  }, []);

  const handleSyncWalletBalance = useCallback((nextBalance) => {
    if (typeof nextBalance === "number" && Number.isFinite(nextBalance)) {
      const safeBalance = Math.max(0, nextBalance);
      setWalletBalance((prev) => (prev === safeBalance ? prev : safeBalance));
    }
  }, []);

  const outletContext = useMemo(
    () => ({
      userId,
      activeTab,
      setActiveTab,
      personalInfo,
      setPersonalInfo,
      savedPersonalInfo,
      avatarFile,
      profileError,
      setProfileError,
      isHydrating,
      addresses,
      setAddresses,
      orderStats,
      walletBalance,
      handleAvatarChange,
      handleClearAvatarPreview,
      handleProfileSaved,
      handleRefreshAddresses,
      handleLogout,
      handleSyncOrderTotal,
      handleSyncWalletBalance,
      showToast,
    }),
    [
      userId,
      activeTab,
      setActiveTab,
      personalInfo,
      savedPersonalInfo,
      avatarFile,
      profileError,
      isHydrating,
      addresses,
      orderStats,
      walletBalance,
      handleAvatarChange,
      handleClearAvatarPreview,
      handleProfileSaved,
      handleRefreshAddresses,
      handleLogout,
      handleSyncOrderTotal,
      handleSyncWalletBalance,
      showToast,
    ]
  );

  return (
    <div className={`min-h-screen font-sans antialiased ${theme.page}`}>
      {toastMessage && (
        <div
          role={toastMessage.type === "error" ? "alert" : "status"}
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border bg-[#151515] px-5 py-3.5 text-sm text-white shadow-2xl animate-in slide-in-from-bottom-5 ${
            toastMessage.type === "error"
              ? "border-red-500/45"
              : "border-[#FFB400]/40"
          }`}
        >
          {toastMessage.type === "error" ? (
            <AlertCircle size={18} className="shrink-0 text-red-400" />
          ) : (
            <CheckCircle2 size={18} className="shrink-0 text-[#FFB400]" />
          )}
          <span className="font-medium">{toastMessage.text}</span>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
        {/* Shared Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs text-white/50"
        >
          <Link to="/" className="transition-colors hover:text-[#FFB400]">
            Home
          </Link>
          <ChevronRight size={13} className="shrink-0" />
          <Link to="/account" className="transition-colors hover:text-[#FFB400]">
            My Account
          </Link>
          <ChevronRight size={13} className="shrink-0" />
          <span className="font-medium text-[#FFB400]">
            {TAB_LABELS[activeTab] || "Personal Profile"}
          </span>
        </nav>

        {/* Recoverable Top Error Banner */}
        {loadError && (
          <div
            role="alert"
            className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3 text-sm text-red-300">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={handleRetryHydration}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#FFB400] px-4 py-2 text-xs font-bold text-[#0F0F0F] hover:bg-[#FFB400]/90 cursor-pointer ${focusRing}`}
            >
              <RefreshCw size={14} />
              <span>Retry</span>
            </button>
          </div>
        )}

        <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
          <AccountSidebar
            personalInfo={personalInfo}
            isHydrating={isHydrating}
            orderTotal={orderStats.total}
            addressCount={addresses.length}
            walletBalance={walletBalance}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onDropdownNavigate={handleMobileDropdownNavigate}
            onAvatarChange={handleAvatarChange}
            onLogout={handleLogout}
          />

          {/* ============================================================================ */}
          {/* SECTION 5: WELCOME HEADER, SHARED MOBILE PILL TABS & ACTIVE ACCOUNT OUTLET   */}
          {/* ============================================================================ */}
          {/* What this does: Renders the shared Welcome box above the mobile horizontal   */}
          {/* pill bar (< 1024px) so the pills sit directly over <Outlet /> across both    */}
          {/* /account and /account/orders without shifting vertically on tab switches.    */}
          {/* In simple English: Like a fixed welcome signboard above a row of folder tabs */}
          {/* sitting right over the open folder — tapping a tab just flips the page below.*/}
          <div className="min-w-0 flex-1">
            <AccountHeroHeader
              firstName={personalInfo.firstName}
              isHydrating={isHydrating}
            />

            <nav
              ref={mobilePillsAnchorRef}
              aria-label="Mobile Account Sections"
              className="relative mb-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                const pillClassName = `shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${focusRing} ${
                  isActive
                    ? "bg-[#FFB400] text-[#0F0F0F] shadow-sm"
                    : "bg-[#181818] text-white/70 hover:bg-[#202020] hover:text-white"
                }`;

                if (item.link) {
                  return (
                    <Link
                      key={item.id}
                      to={item.link}
                      state={{ skipScrollReset: true }}
                      data-active={isActive ? "true" : undefined}
                      aria-current={isActive ? "page" : undefined}
                      className={pillClassName}
                    >
                      {item.label}
                    </Link>
                  );
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    data-active={isActive ? "true" : undefined}
                    aria-pressed={isActive}
                    onClick={() => setActiveTab(item.id, { skipScrollReset: true })}
                    className={pillClassName}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <Outlet context={outletContext} />
          </div>

          {/* Mobile-Only Personal Atelier Tailor Card anchored at the bottom of the page */}
          <div className="lg:hidden">
            <AtelierConciergeCard />
          </div>
        </div>
      </div>
    </div>
  );
}

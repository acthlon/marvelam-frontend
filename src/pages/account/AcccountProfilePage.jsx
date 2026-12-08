import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { AlertCircle, CheckCircle2, ChevronRight, RefreshCw } from "lucide-react";
import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";
import AccountSidebar from "../../components/account/AccountSidebar";
import AccountHeroHeader from "../../components/account/AccountHeroHeader";
import ProfileDetailsSection from "../../components/account/ProfileDetailsSection";
import AddressesSection from "../../components/account/AddressesSection";
import SecuritySection from "../../components/account/SecuritySection";
import MeasurementsSection from "../../components/account/MeasurementsSection";
import PreferencesSection from "../../components/account/PreferencesSection";
import {
  createEmptyProfile,
  DEFAULT_MEASUREMENT_PROFILES,
  extractDrfErrors,
  mapProfileFromApi,
  MAX_AVATAR_BYTES,
  readScopedJson,
} from "../../components/account/accountUtils";
import apiClient, {
  ENDPOINTS,
  getUserId,
  isAuthenticated,
  logout,
} from "../../utils/client";
import { focusRing, theme } from "../../utils/theme";


const VALID_TABS = new Set([
  "profile",
  "measurements",
  "addresses",
  "security",
  "preferences",
]);

const TAB_LABELS = {
  profile: "Personal Profile",
  measurements: "Bespoke Measurements",
  addresses: "Saved Addresses",
  security: "Account Security",
  preferences: "Preferences",
};

export default function AccountProfilePage({ standalone = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const toastTimerRef = useRef(null);
  const previewBlobUrlRef = useRef(null);

  const storedEmail =
    localStorage.getItem("mac_user_email") ||
    sessionStorage.getItem("mac_user_email") ||
    "";

  const userId = getUserId();
  const authenticated = isAuthenticated() && Boolean(userId);

  useEffect(() => {
    if (!authenticated) {
      navigate("/login", {
        state: {
          from: { pathname: "/account" },
          infoMsg: "Please sign in to access your account.",
        },
        replace: true,
      });
    }
  }, [authenticated, navigate]);

  const activeTab = useMemo(() => {
    try {
      const tab = new URLSearchParams(location.search).get("tab");
      return VALID_TABS.has(tab) ? tab : "profile";
    } catch {
      return "profile";
    }
  }, [location.search]);

  const setActiveTab = useCallback(
    (tabId) => {
      navigate(
        { pathname: location.pathname, search: `?tab=${encodeURIComponent(tabId)}` },
        { replace: true }
      );
    },
    [location.pathname, navigate]
  );

  // Shared Hydration & Toast State
  const [isHydrating, setIsHydrating] = useState(authenticated);
  const [loadError, setLoadError] = useState("");
  const [toastMessage, setToastMessage] = useState(null);

  // Live Server-Backed State
  const [personalInfo, setPersonalInfo] = useState(() =>
    createEmptyProfile(storedEmail)
  );
  const [savedPersonalInfo, setSavedPersonalInfo] = useState(() =>
    createEmptyProfile(storedEmail)
  );
  const [avatarFile, setAvatarFile] = useState(null);
  const [profileError, setProfileError] = useState("");
  const [addresses, setAddresses] = useState([]);
  const [orderStats, setOrderStats] = useState({ total: 0, completed: 0, inTransit: 0 });

  // Measurements state lifted only so Hero Header shows live Fit Profiles count
  const measurementsStorageKey = userId ? `mac_measurements_${userId}` : null;
  const [measurementState, setMeasurementState] = useState(() =>
    readScopedJson(userId ? `mac_measurements_${userId}` : null, {
      unit: "inches",
      activeProfile: "Agbada Traditional",
      profiles: DEFAULT_MEASUREMENT_PROFILES,
    })
  );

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

  // ============================================================================
  // SECTION 2: PARALLEL BACKEND HYDRATION
  // ============================================================================
  const fetchAddressesFromBackend = useCallback(async () => {
    try {
      const res = await apiClient.get(ENDPOINTS.CHECKOUT);
      return Array.isArray(res?.data?.delivery_address) ? res.data.delivery_address : [];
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

    const [profileRes, addressesRes, ordersRes] = await Promise.allSettled([
      apiClient.get(ENDPOINTS.USER_PROFILE(activeUserId)),
      fetchAddressesFromBackend(),
      apiClient.get(ENDPOINTS.ORDERS),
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

  // ============================================================================
  // SECTION 3: CROSS-SECTION HANDLERS (LOGOUT & AVATAR PREVIEW)
  // ============================================================================
  const handleLogout = async (e) => {
    e?.preventDefault();
    try {
      await logout();
    } catch {
      // Local purge is guaranteed in client.js
    } finally {
      navigate("/login");
    }
  };

  const handleClearAvatarPreview = useCallback(() => {
    if (previewBlobUrlRef.current) {
      URL.revokeObjectURL(previewBlobUrlRef.current);
      previewBlobUrlRef.current = null;
    }
    setAvatarFile(null);
  }, []);

  const handleAvatarChange = (e) => {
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
  };

  const handleProfileSaved = (updatedProfile) => {
    setPersonalInfo(updatedProfile);
    setSavedPersonalInfo(updatedProfile);
    if (updatedProfile.email) {
      const storage = localStorage.getItem("mac_auth_token")
        ? localStorage
        : sessionStorage;
      storage.setItem("mac_user_email", updatedProfile.email);
    }
  };

  const handleRefreshAddresses = async () => {
    const latest = await fetchAddressesFromBackend();
    setAddresses(latest);
  };

  // ============================================================================
  // SECTION 4: COMPOSITIONAL RENDER
  // ============================================================================
  const mainContent = (
    <div className={`min-h-screen font-sans ${theme.page}`}>
      {toastMessage && (
        <div
          role={toastMessage.type === "error" ? "alert" : "status"}
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border bg-[#151515] px-5 py-3.5 text-sm text-white shadow-2xl animate-in slide-in-from-bottom-5 ${
            toastMessage.type === "error" ? "border-red-500/45" : "border-[#FFB400]/40"
          }`}
        >
          {toastMessage.type === "error" ? (
            <AlertCircle size={18} className="text-red-400 shrink-0" />
          ) : (
            <CheckCircle2 size={18} className="text-[#FFB400] shrink-0" />
          )}
          <span className="font-medium">{toastMessage.text}</span>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs text-white/50"
        >
          <Link to="/" className="hover:text-[#FFB400] transition-colors">
            Home
          </Link>
          <ChevronRight size={13} className="shrink-0" />
          <Link to="/account/orders" className="hover:text-[#FFB400] transition-colors">
            My Account
          </Link>
          <ChevronRight size={13} className="shrink-0" />
          <span className="text-[#FFB400] font-medium">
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

        <div className="flex flex-col gap-8 lg:flex-row">
          <AccountSidebar
            personalInfo={personalInfo}
            isHydrating={isHydrating}
            orderTotal={orderStats.total}
            addressCount={addresses.length}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onAvatarChange={handleAvatarChange}
            onLogout={handleLogout}
          />

          <section className="flex-1 min-w-0">
            <AccountHeroHeader
              firstName={personalInfo.firstName}
              city={personalInfo.city}
              state={personalInfo.state}
              country={personalInfo.country}
              isHydrating={isHydrating}
              orderStats={orderStats}
              addresses={addresses}
              fitProfilesCount={Object.keys(measurementState.profiles).length}
              activeTab={activeTab}
              onSelectTab={setActiveTab}
            />

            {activeTab === "profile" && (
              <ProfileDetailsSection
                userId={userId}
                personalInfo={personalInfo}
                savedPersonalInfo={savedPersonalInfo}
                avatarFile={avatarFile}
                profileError={profileError}
                isHydrating={isHydrating}
                onChangePersonalInfo={setPersonalInfo}
                onAvatarChange={handleAvatarChange}
                onClearAvatarPreview={handleClearAvatarPreview}
                onProfileSaved={handleProfileSaved}
                onProfileError={setProfileError}
                showToast={showToast}
              />
            )}

            {activeTab === "measurements" && (
              <MeasurementsSection
                measurementState={measurementState}
                storageKey={measurementsStorageKey}
                onMeasurementStateChange={setMeasurementState}
                showToast={showToast}
              />
            )}

            {activeTab === "addresses" && (
              <AddressesSection
                addresses={addresses}
                personalInfo={personalInfo}
                isHydrating={isHydrating}
                onAddressesChange={setAddresses}
                onRefreshAddresses={handleRefreshAddresses}
                showToast={showToast}
              />
            )}

            {activeTab === "security" && (
              <SecuritySection
                userId={userId}
                userEmail={personalInfo.email}
                onLogout={handleLogout}
                showToast={showToast}
              />
            )}

            {activeTab === "preferences" && (
              <PreferencesSection userId={userId} showToast={showToast} />
            )}
          </section>
        </div>
      </div>
    </div>
  );

  if (standalone) {
    return (
      <div className="flex min-h-screen flex-col bg-[#0F0F0F]">
        <Header />
        <main className="flex-1">{mainContent}</main>
        <Footer />
      </div>
    );
  }

  return mainContent;
}

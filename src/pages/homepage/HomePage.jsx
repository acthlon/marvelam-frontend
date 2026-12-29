import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { Banner } from "../../components/home/Banner";
import { ReadyMadeCategory } from "../../components/home/ReadyMadeCategory";
import { FlashSales } from "../../components/home/FlashSales";
import { NewArrivals } from "../../components/home/NewArrivals";
import { FabricCategories } from "../../components/home/FabricsCategories";
import { Reviews } from "../../components/home/Reviews";
import apiClient, {
  ENDPOINTS,
  getUserId,
  isAuthenticated,
  setAdminStatus,
} from "../../utils/client";

let cachedHomeData = null;
let cachedHomeAuthKey = null;

const resolveHomeAuthKey = () =>
  isAuthenticated() ? `user:${getUserId() || "authed"}` : "guest";

function HomePage() {
  const authKey = resolveHomeAuthKey();
  const hasValidCache = Boolean(cachedHomeData && cachedHomeAuthKey === authKey);

  // Re-fetch automatically whenever login/logout switches the active identity
  const [homeData, setHomeData] = useState(hasValidCache ? cachedHomeData : null);
  const [loading, setLoading] = useState(!hasValidCache);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [, setAuthTick] = useState(0);
  const location = useLocation();

  useEffect(() => {
    const onAuthChange = () => setAuthTick((n) => n + 1);
    window.addEventListener("auth:session-expired", onAuthChange);
    window.addEventListener("auth:session-updated", onAuthChange);
    return () => {
      window.removeEventListener("auth:session-expired", onAuthChange);
      window.removeEventListener("auth:session-updated", onAuthChange);
    };
  }, []);

  useEffect(() => {
    if (cachedHomeData && cachedHomeAuthKey === authKey) {
      setHomeData(cachedHomeData);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    const fetchHomeData = async () => {
      try {
        const response = await apiClient.get(ENDPOINTS.HOME, {
          signal: controller.signal,
        });
        const data = response.data;
        cachedHomeData = data;
        cachedHomeAuthKey = authKey;
        setHomeData(data);
        setAdminStatus(Boolean(data?.is_admin), data?.admin_url);
        setError(null);
      } catch (err) {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        console.error("Failed to load homepage data:", err);
        setError("Unable to load storefront content. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchHomeData();
    return () => controller.abort();
  }, [authKey, retryCount]);

  const handleRetry = () => {
    cachedHomeData = null;
    cachedHomeAuthKey = null;
    setError(null);
    setLoading(true);
    setRetryCount((prev) => prev + 1);
  };

  const bannersData = homeData?.banners || [];
  const productCategoryData = homeData?.product_categories || [];
  const fabricCategoriesData = homeData?.material_categories || [];
  const featuredItems = homeData?.featured_items || [];
  const newArrivals = homeData?.new_arrivals || [];
  const reviewsData = homeData?.reviews || [];

  useEffect(() => {
    if (location.hash === "#categories" && homeData) {
      const categorySection = document.getElementById("categories");
      if (categorySection) {
        setTimeout(() => {
          const header = document.querySelector("header");
          const headerHeight = header ? header.offsetHeight : 175;
          const totalOffset = headerHeight + 90; // Centered offset

          const targetPosition =
            categorySection.getBoundingClientRect().top +
            window.pageYOffset -
            totalOffset;

          window.scrollTo({
            top: targetPosition,
            behavior: "smooth",
          });
        }, 100);
      }
    }
  }, [location.hash, homeData]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-white/70 sm:px-8">
        Loading storefront...
      </div>
    );
  }

  if (error && !homeData) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-8">
        <p className="text-sm font-medium text-red-400">{error}</p>
        <button
          type="button"
          onClick={handleRetry}
          className="mt-4 rounded-xl bg-[#FFB400] px-5 py-2.5 font-sans text-xs font-semibold text-[#0F0F0F] transition-transform duration-200 hover:scale-105"
        >
          Try Again
        </button>
      </div>
    );
  }
  return (
    <>
      <Banner banners={bannersData} />
      <div id="categories" className="scroll-mt-[200px]">
        <ReadyMadeCategory productCategories={productCategoryData} />
        <FabricCategories fabricCategories={fabricCategoriesData} />
      </div>
      <FlashSales featuredItems={featuredItems} />
      <NewArrivals newArrivals={newArrivals} />
      <Reviews reviews={reviewsData} />
    </>
  );
}

export default HomePage;


import { useState, useEffect } from "react";

import ToolBarAndGrid from "../../components/catalog/ToolBarAndGrid";
import PageHero from "../../components/catalog/PageHero";
import Sidebar from "../../components/catalog/SideBar";
import apiClient, {ENDPOINTS} from "../../utils/client"

function ReadyMadeCatalogPage() {
  const [catalogData, setCatalogData] = useState({
    count: 0,
    next: null,
    previous: null,
    results: [],
    all_products_categories: [],
  });
  const [selectedQualityCategory, setSelectedQualityCategory] = useState("all");
  const [selectedRating, setSelectedRating] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [maxPrice, setMaxPrice] = useState(200000);
  // ============================================================================
  // SECTION 1: Filter Drawer Open/Closed State
  // ============================================================================
  // What this does: Tracks whether the Filter Products drawer is open (starts closed).
  // In simple English: One shared light switch—clicking Filters turns it ON,
  // and clicking X, Done, or the dark backdrop turns it OFF.
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [error, setError] = useState(null);

  const loadCatalogData = async () => {
    try {

      setError(null);
      const response = await apiClient.get(ENDPOINTS.PRODUCTS);
      setCatalogData(response.data);
    } catch (err) {
      console.error(
        "Catalog API unreachable:",
        err.response?.status,
        err.message,
      );
      setError(
        err.response?.status === 502
          ? "Server is waking up from sleep. Retrying in a few seconds..."
          : "Failed to load catalog products.",
      );
    } 
  };

  useEffect(() => {
    loadCatalogData();
  }, []);
  return (
    <>
      <PageHero />
      <main className="mx-auto mt-8 flex max-w-7xl flex-col gap-8 px-4 pb-16 sm:px-8 lg:flex-row">
        <Sidebar
          catalogData={catalogData}
          maxPrice={maxPrice}
          setMaxPrice={setMaxPrice}
          selectedCategory={selectedCategory}
          selectedQualityCategory={selectedQualityCategory}
          selectedRating={selectedRating}
          isMobileOpen={isFilterOpen}
          onCloseMobile={() => setIsFilterOpen(false)}
        />
        <ToolBarAndGrid
          catalogData={catalogData}
          onOpenMobileFilters={() => setIsFilterOpen(true)}
        />
      </main>
    </>
  );
}

export default ReadyMadeCatalogPage;

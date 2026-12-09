import { useState, useEffect } from "react";
import { useSearchParams } from "react-router";
import ToolBarAndGrid from "../../components/catalog/ToolBarAndGrid";
import PageHero from "../../components/catalog/PageHero";
import Sidebar from "../../components/catalog/SideBar";
import apiClient, { ENDPOINTS } from "../../utils/client";
import formatNaira from "../../utils/formatNaira";
import toTitleCase from "../../utils/textFormatter";

const DEFAULT_MAX_PRICE = 500000;
const SORT_LABELS = {
  price: "Price: Low to High",
  "-price": "Price: High to Low",
  quality_category: "Quality: A to Z",
  "-quality_category": "Quality: Z to A",
};

export default function FabricsCatalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [catalogData, setCatalogData] = useState({
    count: 0,
    next: null,
    previous: null,
    results: [],
    all_material_categories: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // ============================================================================
  // SECTION 1: URL Query Params as Single Source of Truth
  // ============================================================================
  // What this does: Reads active page, filters, search, and sort directly from URL.
  // In simple English: Keeps the browser address bar as the master whiteboard so
  // refreshing, sharing links, and ScrollToTop all stay perfectly in sync.
  const currentPage = Math.max(
    1,
    parseInt(searchParams.get("page") || "1", 10) || 1,
  );
  const selectedCategory =
    searchParams.get("category") || searchParams.get("categories") || "all";
  const selectedQualityCategory = searchParams.get("quality_category") || "all";
  const selectedRating = searchParams.get("ratings") || "all";
  const maxPrice = Number(searchParams.get("max_price") || DEFAULT_MAX_PRICE);
  const searchQuery = searchParams.get("search") || "";
  const sortBy = searchParams.get("ordering") || "";

  // Track active typing only; fall back to URL searchQuery so Back/Forward stays synced
  const [draftSearch, setDraftSearch] = useState(null);
  const displayedSearch = draftSearch ?? searchQuery;

  // ============================================================================
  // SECTION 2: Filter & Pagination Mutators (Reset to Page 1 on Filter Change)
  // ============================================================================
  // What this does: Updates URL query parameters and clears `page` on filter edits.
  // In simple English: Whenever you change a filter, we jump back to page 1 so
  // the backend never gets asked for page 2 of a 1-page filtered result.
  const updateFilterParam = (key, value, defaultValue = "all") => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("page");
      if (key === "category") next.delete("categories");
      if (value === defaultValue || value === "" || value === null) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
      return next;
    });
  };

  const handlePageChange = (newPage) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (newPage <= 1) {
        next.delete("page");
      } else {
        next.set("page", String(newPage));
      }
      return next;
    });
  };

  const handleResetFilters = () => {
    setDraftSearch(null);
    setSearchParams({});
  };

  // Debounce typed search before pushing to URL (automatically cleans up on unmount)
  useEffect(() => {
    if (draftSearch === null) return;
    const timer = setTimeout(() => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.delete("page");
        const trimmed = draftSearch.trim();
        if (trimmed) next.set("search", trimmed);
        else next.delete("search");
        return next;
      });
      setDraftSearch(null);
    }, 350);
    return () => clearTimeout(timer);
  }, [draftSearch, setSearchParams]);

  // Build readable active filter chips for the toolbar pill bar
  const activeFilters = [];
  if (selectedCategory !== "all") {
    const matchedCat = catalogData?.all_material_categories?.find(
      (cat) => String(cat?.name || "").toLowerCase() === selectedCategory.toLowerCase(),
    );
    activeFilters.push({
      key: "category",
      label: `Category: ${matchedCat?.name_display || selectedCategory}`,
      onRemove: () => updateFilterParam("category", "all"),
    });
  }
  if (selectedQualityCategory !== "all") {
    activeFilters.push({
      key: "quality",
      label: `Quality: ${toTitleCase(selectedQualityCategory)}`,
      onRemove: () => updateFilterParam("quality_category", "all"),
    });
  }
  if (selectedRating !== "all") {
    activeFilters.push({
      key: "rating",
      label: `Rating: ${selectedRating}.0${Number(selectedRating) === 5 ? "" : "+"}`,
      onRemove: () => updateFilterParam("ratings", "all"),
    });
  }
  if (maxPrice < DEFAULT_MAX_PRICE) {
    activeFilters.push({
      key: "price",
      label: `Max: ${formatNaira(maxPrice)}`,
      onRemove: () => updateFilterParam("max_price", DEFAULT_MAX_PRICE, DEFAULT_MAX_PRICE),
    });
  }
  if (searchQuery) {
    activeFilters.push({
      key: "search",
      label: `Search: "${searchQuery}"`,
      onRemove: () => {
        setDraftSearch(null);
        updateFilterParam("search", "", "");
      },
    });
  }
  if (sortBy) {
    activeFilters.push({
      key: "sort",
      label: `Sort: ${SORT_LABELS[sortBy] || sortBy}`,
      onRemove: () => updateFilterParam("ordering", "", ""),
    });
  }

  // ============================================================================
  // SECTION 3: Server-Side Fetch on Filter / Sort / Page Change
  // ============================================================================
  // What this does: Requests filtered & paginated materials from Django REST API.
  // In simple English: Hands the shopper's active filter slip to the backend clerk
  // and cancels any older slow request if the shopper clicks again quickly.
  useEffect(() => {
    const controller = new AbortController();

    const fetchMaterials = async () => {
      setError(null);
      setLoading(true);
      try {
        const params = {};
        if (currentPage > 1) params.page = currentPage;
        if (selectedCategory !== "all") params.category = selectedCategory;
        if (selectedQualityCategory !== "all")
          params.quality_category = selectedQualityCategory;
        if (selectedRating !== "all") params.ratings = selectedRating;
        if (maxPrice < DEFAULT_MAX_PRICE) params.max_price = maxPrice;
        if (searchQuery.trim()) params.search = searchQuery.trim();
        if (sortBy) params.ordering = sortBy;

        const response = await apiClient.get(ENDPOINTS.MATERIALS, {
          params,
          signal: controller.signal,
        });
        setCatalogData(response.data);
      } catch (err) {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        console.error(
          "Materials API request failed:",
          err.response?.status,
          err.message,
        );
        setError("Failed to load fabrics. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchMaterials();
    return () => controller.abort();
  }, [
    currentPage,
    selectedCategory,
    selectedQualityCategory,
    selectedRating,
    maxPrice,
    searchQuery,
    sortBy,
  ]);

  return (
    <>
      <PageHero
        title="Fabrics Collection"
        description="Explore our curated selection of luxury and traditional fabrics—lace, aso oke, adire, ankara, and silk—crafted for bespoke elegance."
        breadcrumb="Fabrics Collection"
      />
      <main className="mx-auto mt-8 flex max-w-7xl flex-col gap-8 px-4 pb-16 sm:px-8 lg:flex-row">
        <Sidebar
          catalogData={catalogData}
          maxPrice={maxPrice}
          setMaxPrice={(price) =>
            updateFilterParam("max_price", price, DEFAULT_MAX_PRICE)
          }
          selectedCategory={selectedCategory}
          setSelectedCategory={(cat) => updateFilterParam("category", cat)}
          selectedQualityCategory={selectedQualityCategory}
          setSelectedQualityCategory={(quality) =>
            updateFilterParam("quality_category", quality)
          }
          selectedRating={selectedRating}
          setSelectedRating={(rating) => updateFilterParam("ratings", rating)}
          isMobileOpen={isFilterOpen}
          onCloseMobile={() => setIsFilterOpen(false)}
        />
        <ToolBarAndGrid
          catalogData={catalogData}
          currentPage={currentPage}
          onPageChange={handlePageChange}
          searchQuery={displayedSearch}
          onSearchChange={setDraftSearch}
          sortBy={sortBy}
          onSortChange={(order) => updateFilterParam("ordering", order, "")}
          activeFilters={activeFilters}
          onResetFilters={handleResetFilters}
          loading={loading}
          error={error}
          onOpenMobileFilters={() => setIsFilterOpen(true)}
        />
      </main>
    </>
  );
}

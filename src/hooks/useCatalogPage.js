import { useState, useEffect } from "react";
import { useSearchParams } from "react-router";
import apiClient from "../utils/client";
import formatNaira from "../utils/formatNaira";
import toTitleCase from "../utils/textFormatter";

export const DEFAULT_MAX_PRICE = 500000;

const SORT_LABELS = {
  price: "Price: Low to High",
  "-price": "Price: High to Low",
  quality_category: "Quality: A to Z",
  "-quality_category": "Quality: Z to A",
};

// Normalizes category links (`?categories=<CODE>` or `?category=<CODE>`) to the backend filter code
export const getCategoryCode = (cat) => {
  if (cat?.link) {
    try {
      const url = new URL(cat.link, "http://localhost");
      const param =
        url.searchParams.get("category") || url.searchParams.get("categories");
      if (param) return param;
    } catch {
      // Fall back to cat.name if cat.link is malformed
    }
  }
  return cat?.name || "";
};

// ============================================================================
// SECTION 1: Shared URL-Driven Catalog Hook
// ============================================================================
// What this does: Centralizes URL query state, debounced search, active filter
// pills, pagination, and AbortController-backed DRF fetching for catalog pages.
// In simple English: Acts as the shared control desk between the browser URL
// bar and the Django catalog API so Fabrics and Ready-Made stay identical.
export function useCatalogPage({
  endpoint,
  categoryKey,
  errorMessage,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [catalogData, setCatalogData] = useState({
    count: 0,
    next: null,
    previous: null,
    results: [],
    [categoryKey]: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Read active filter, search, sort, and page values directly from the URL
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
  // SECTION 2: URL Param & Pagination Mutators
  // ============================================================================
  // What this does: Updates URL search params while resetting page to 1 on edits.
  // In simple English: Whenever a filter changes, we clear `page` so the API
  // doesn't return an empty page 2 for a smaller filtered result set.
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

  // Debounce typed search 350ms before pushing to URL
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

  // Build active filter pills for ToolBarAndGrid
  const activeFilters = [];
  if (selectedCategory !== "all") {
    const target = selectedCategory.toLowerCase();
    const matchedCat = catalogData?.[categoryKey]?.find((cat) =>
      [cat?.name, getCategoryCode(cat)].some(
        (code) => String(code || "").toLowerCase() === target,
      ),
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
      onRemove: () =>
        updateFilterParam("max_price", DEFAULT_MAX_PRICE, DEFAULT_MAX_PRICE),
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
  // SECTION 3: Server-Side Fetch with AbortController Cancellation
  // ============================================================================
  // What this does: Sends active query params to DRF and aborts stale requests.
  // In simple English: Hands the shopper's current filter slip to the backend
  // and cancels any slower earlier request if they click again right away.
  useEffect(() => {
    const controller = new AbortController();

    const fetchCatalog = async () => {
      setError(null);
      setLoading(true);
      try {
        const params = {};
        if (currentPage > 1) params.page = currentPage;
        if (selectedCategory !== "all") params.category = selectedCategory;
        if (selectedQualityCategory !== "all") {
          params.quality_category = selectedQualityCategory;
        }
        if (selectedRating !== "all") params.ratings = selectedRating;
        if (maxPrice < DEFAULT_MAX_PRICE) params.max_price = maxPrice;
        if (searchQuery.trim()) params.search = searchQuery.trim();
        if (sortBy) params.ordering = sortBy;

        const response = await apiClient.get(endpoint, {
          params,
          signal: controller.signal,
        });
        setCatalogData(response.data);
      } catch (err) {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        console.error(
          "Catalog API request failed:",
          err.response?.status,
          err.message,
        );
        setError(errorMessage);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchCatalog();
    return () => controller.abort();
  }, [
    endpoint,
    errorMessage,
    currentPage,
    selectedCategory,
    selectedQualityCategory,
    selectedRating,
    maxPrice,
    searchQuery,
    sortBy,
  ]);

  return {
    catalogData,
    loading,
    error,
    isFilterOpen,
    setIsFilterOpen,
    currentPage,
    selectedCategory,
    selectedQualityCategory,
    selectedRating,
    maxPrice,
    displayedSearch,
    sortBy,
    activeFilters,
    updateFilterParam,
    handlePageChange,
    handleResetFilters,
    setDraftSearch,
  };
}

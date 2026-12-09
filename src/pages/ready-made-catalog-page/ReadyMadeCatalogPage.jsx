import ToolBarAndGrid from "../../components/catalog/ToolBarAndGrid";
import PageHero from "../../components/catalog/PageHero";
import Sidebar from "../../components/catalog/SideBar";
import { ENDPOINTS } from "../../utils/client";
import { DEFAULT_MAX_PRICE, useCatalogPage } from "../../hooks/useCatalogPage";

// ============================================================================
// SECTION 1: Ready-Made Catalog Page
// ============================================================================
// What this does: Wires the shared URL-driven catalog hook to ENDPOINTS.PRODUCTS.
// In simple English: Connects the Ready-Made page hero, filter sidebar, and
// product grid to the backend products catalog via URL params.
export default function ReadyMadeCatalogPage() {
  const {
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
  } = useCatalogPage({
    endpoint: ENDPOINTS.PRODUCTS,
    categoryKey: "all_product_categories",
    errorMessage: "Failed to load ready-made products. Please try again.",
  });

  return (
    <>
      <PageHero
        title="Ready-Made Collection"
        description="Timeless designs, ready for you. Discover our premium collection of ready-made dresses crafted for elegance, comfort and confidence."
        breadcrumb="Ready-Made Collection"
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

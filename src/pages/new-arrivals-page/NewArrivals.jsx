import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import ToolBarAndGrid from "../../components/catalog/ToolBarAndGrid";
import Sidebar from "../../components/catalog/SideBar";
import { ENDPOINTS } from "../../utils/client";
import {
  DEFAULT_MAX_PRICE,
  getCategoryCode,
  useCatalogPage,
} from "../../hooks/useCatalogPage";
import { focusRing, hideScrollbar, theme } from "../../utils/theme";

const EXTRA_SORT_OPTIONS = [{ value: "-created_at", label: "Newest First" }];

const buildCategoryList = (categories = [], fallbackTypeLabel) =>
  categories.map((cat) => ({
    ...cat,
    type_label: cat?.type_label || fallbackTypeLabel,
  }));


export default function NewArrivalPage() {
  const {
    catalogData,
    loading,
    error,
    isFilterOpen,
    setIsFilterOpen,
    currentPage,
    selectedType,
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
    retry,
  } = useCatalogPage({
    endpoint: ENDPOINTS.NEW_ARRIVALS,
    categoryKey: ["product_categories", "material_categories"],
    typeParamKey: "type",
    errorMessage: "Failed to load new arrivals. Please try again.",
  });

  const counts = catalogData?.counts;
  const totalCount = catalogData?.count ?? 0;
  const rawResults = catalogData?.results || [];

 
  const hasMixedMismatch =
    selectedType !== "all" &&
    rawResults.some(
      (item) => item?.model_type && item.model_type !== selectedType,
    );

  const displayCatalogData = hasMixedMismatch
    ? (() => {
        const filtered = rawResults.filter(
          (item) => item?.model_type === selectedType,
        );
        return {
          ...catalogData,
          results: filtered,
          count: counts?.[selectedType] ?? filtered.length,
        };
      })()
    : catalogData;

  const productCategories = buildCategoryList(
    catalogData?.product_categories || catalogData?.all_product_categories,
    "Ready-Made",
  );
  const materialCategories = buildCategoryList(
    catalogData?.material_categories || catalogData?.all_material_categories,
    "Fabric",
  );

  const visibleCategories =
    selectedType === "products"
      ? productCategories
      : selectedType === "materials"
        ? materialCategories
        : [...productCategories, ...materialCategories];

  const drawerCategoryTitle =
    selectedType === "products"
      ? "Ready-Made Categories"
      : selectedType === "materials"
        ? "Fabric Categories"
        : "All Categories";

  const departmentTabs = [
    {
      value: "all",
      label: "All Drops",
      count: counts?.all ?? (catalogData?.count != null ? totalCount : null),
    },
    {
      value: "products",
      label: "Ready-Made",
      count: counts?.products ?? null,
    },
    {
      value: "materials",
      label: "Luxury Fabrics",
      count: counts?.materials ?? null,
    },
  ];

  const normalizedSelectedCategory = String(selectedCategory || "").toLowerCase();

  return (
    <div className={`min-h-full overflow-x-hidden ${theme.page}`}>
      
      <section className="relative border-b border-white/10 bg-gradient-to-b from-[#151515] via-[#111111] to-[#0F0F0F]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(ellipse_at_top,rgba(255,180,0,0.12),transparent_70%)]"
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-8 sm:pb-10">
         
          <nav
            aria-label="Breadcrumb"
            className="mb-5 font-sans text-xs text-white/50"
          >
            <ol className="flex items-center gap-2">
              <li>
                <Link
                  to="/"
                  className={`rounded-sm transition-colors hover:text-[#FFB400] ${focusRing}`}
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight size={12} />
              </li>
              <li className="text-[#FFB400]">New Arrivals</li>
            </ol>
          </nav>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB400]/35 bg-[#FFB400]/10 px-3 py-1 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FFB400]">
                
                JUST IN • ATELIER DROPS
              </span>

              <h1 className="mt-4 font-display text-4xl font-normal tracking-tight text-[#F9FAFB] sm:text-5xl lg:text-6xl">
                New Arrivals
              </h1>

              <p className="mt-3 max-w-lg font-sans text-sm leading-relaxed text-white/65">
                Fresh from the Marvelam atelier—limited-run ready-made silhouettes
                and newly sourced heritage textiles curated for the season.
              </p>
            </div>


            <div
              role="group"
              aria-label="Filter new arrivals by department"
              className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#0F0F0F]/80 p-1.5 backdrop-blur-sm self-start lg:self-end"
            >
              {departmentTabs.map((tab) => {
                const isActive = selectedType === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => updateFilterParam("type", tab.value)}
                    className={`rounded-xl border px-3.5 py-2 font-sans text-xs transition-all duration-150 sm:px-4 ${focusRing} ${
                      isActive
                        ? "border-[#FFB400] bg-[#FFB400] font-semibold text-[#0F0F0F] shadow-sm"
                        : "border-white/10 bg-[#151515] font-medium text-white/75 hover:border-[#FFB400]/45 hover:text-white"
                    }`}
                  >
                    {tab.label}
                    {tab.count !== null && tab.count !== undefined && (
                      <span
                        className={`ml-1 ${
                          isActive ? "text-[#0F0F0F]/80" : "text-white/45"
                        }`}
                      >
                        ({tab.count})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

     
      {visibleCategories.length > 0 && (
        <section
          aria-label="Quick category filter"
          className="border-b border-white/10 bg-[#0F0F0F]"
        >
          <div className="mx-auto max-w-7xl px-4 py-3.5 sm:px-8">
            <div
              className={`flex items-center gap-2 overflow-x-auto pb-0.5 ${hideScrollbar}`}
            >
              <button
                type="button"
                aria-pressed={selectedCategory === "all"}
                onClick={() => updateFilterParam("category", "all")}
                className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-1.5 font-sans text-xs transition-colors duration-150 ${focusRing} ${
                  selectedCategory === "all"
                    ? "border-[#FFB400] bg-[#FFB400] font-semibold text-[#0F0F0F]"
                    : "border-white/10 bg-[#151515] text-white/75 hover:border-[#FFB400]/50 hover:text-white"
                }`}
              >
                All
              </button>

              {visibleCategories.map((cat) => {
                const catCode = getCategoryCode(cat);
                const displayName = cat?.name_display || cat?.name;
                const isSelected =
                  Boolean(normalizedSelectedCategory) &&
                  normalizedSelectedCategory === String(catCode).toLowerCase();

                return (
                  <button
                    key={`${cat?.type_label || "cat"}-${cat?.id ?? catCode}`}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => updateFilterParam("category", catCode)}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 font-sans text-xs transition-colors duration-150 ${focusRing} ${
                      isSelected
                        ? "border-[#FFB400] bg-[#FFB400] font-semibold text-[#0F0F0F]"
                        : "border-white/10 bg-[#151515] text-white/75 hover:border-[#FFB400]/50 hover:text-white"
                    }`}
                  >
                    <span>{displayName}</span>
                    {selectedType === "all" && cat?.type_label && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
                          isSelected
                            ? "bg-[#0F0F0F]/15 text-[#0F0F0F]"
                            : "bg-white/5 text-white/45"
                        }`}
                      >
                        {cat.type_label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-8">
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
          drawerOnly
          customCategories={visibleCategories}
          categoryTitle={drawerCategoryTitle}
          drawerTitle="Filter New Arrivals"
          showCategoryTypeLabel={selectedType === "all"}
        />

        <ToolBarAndGrid
          catalogData={displayCatalogData}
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
          onRetry={retry}
          onOpenMobileFilters={() => setIsFilterOpen(true)}
          showDesktopFilterButton
          extraSortOptions={EXTRA_SORT_OPTIONS}
          showTypeBadge
          itemLabel="new arrivals"
          emptyTitle="No new drops match your filters"
          emptyDescription="Try adjusting your department, category, or price filters to discover more arrivals."
          showLoadingSkeleton
        />
      </div>
    </div>
  );
}

import {
  ChevronRight,
  ChevronLeft,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  X,
} from "lucide-react";
import { ItemCard } from "../common/ItemCard";
import { useState } from "react";
import { focusRing } from "../../utils/theme";

// ============================================================================
// SECTION 1: Catalog Toolbar & Product Grid
// ============================================================================
// What this does: Displays the product count, Filters trigger, search/sort bar, and grid.
// In simple English: Holds the control bar above the items, including the Filters button
// that tells the parent page to slide open the Filter Products drawer.
export default function ToolbarAndGrid({
  catalogData,
  currentPage = 1,
  onPageChange,
  searchQuery = "",
  onSearchChange,
  sortBy = "",
  onSortChange,
  activeFilters = [],
  onResetFilters,
  loading = false,
  error = null,
  onOpenMobileFilters,
  showDesktopFilterButton = false,
  extraSortOptions = [],
  showTypeBadge = false,
  itemLabel,
  onRetry,
  emptyTitle,
  emptyDescription,
  showLoadingSkeleton = false,
}) {
  const [view, setView] = useState("grid");

  const itemLists = catalogData?.results || [];
  const totalCount = catalogData?.count || 0;
  const resolvedItemLabel =
    itemLabel || (catalogData?.all_material_categories ? "fabrics" : "products");
  const pageSize = Number(catalogData?.page_size) > 0 ? Number(catalogData.page_size) : 20;
  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalCount);

  return (
    <section className="mt-8 flex-1 min-w-0">
      {/* Top Header */}
      <div className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-center sm:justify-between border-white/10">
        <p className="font-sans text-sm text-white/55">
          Showing {startItem} – {endItem} of {totalCount} {resolvedItemLabel}
        </p>

        {/* Search Input & Sort Dropdown */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Filter Drawer Trigger Button */}
          <button
            type="button"
            onClick={onOpenMobileFilters}
            className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-sans text-sm hover:border-[#FFB400] border-white/15 bg-[#1A1A1A] text-white transition-colors ${
              showDesktopFilterButton ? "" : "lg:hidden"
            } ${focusRing}`}
          >
            <SlidersHorizontal size={14} className="text-[#FFB400]" />
            <span>Filters</span>
          </button>

          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search catalog..."
              aria-label="Search catalog"
              className={`w-44 rounded-md border py-1.5 pl-3 pr-8 font-sans text-sm focus:border-[#FFB400] focus:outline-none border-white/15 bg-[#1A1A1A] text-white placeholder:text-white/40 ${focusRing}`}
            />

            <Search
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40"
            />
          </div>

          <label className="flex items-center gap-2 font-sans text-sm text-white/70">
            Sort by:
            <select
              value={sortBy}
              onChange={(e) => onSortChange?.(e.target.value)}
              className={`rounded-md border px-3 py-1.5 font-sans text-sm focus:border-[#FFB400] focus:outline-none border-white/15 bg-[#1A1A1A] text-white ${focusRing}`}
            >
              <option value="">Default Order</option>
              {extraSortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
              <option value="price">Price: Low to High</option>
              <option value="-price">Price: High to Low</option>
              <option value="quality_category">Quality: A to Z</option>
              <option value="-quality_category">Quality: Z to A</option>
            </select>
          </label>

          {/* Grid / List View Toggle Switcher */}
          <div className="flex items-center gap-1 rounded-md border p-1 border-white/15 bg-[#1A1A1A]">
            <button
              type="button"
              onClick={() => setView("grid")}
              title="Grid View"
              aria-label="Grid View"
              className={`rounded p-1 transition-colors ${focusRing} ${
                view === "grid"
                  ? "bg-[#FFB400] text-[#0F0F0F]"
                  : "text-white/50 hover:text-white"
              }`}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              title="List View"
              aria-label="List View"
              className={`rounded p-1 transition-colors ${focusRing} ${
                view === "list"
                  ? "bg-[#FFB400] text-[#0F0F0F]"
                  : "text-white/50 hover:text-white"
              }`}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Active Filter Pills Bar */}
      {activeFilters.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeFilters.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={filter.onRemove}
              className={`flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1A1A1A] px-3 py-1 font-sans text-xs text-white/85 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] ${focusRing}`}
            >
              <span>{filter.label}</span>
              <X size={12} />
            </button>
          ))}
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className={`px-2 py-1 font-sans text-xs font-medium text-[#FFB400] hover:underline ${focusRing}`}
            >
              Clear all
            </button>
          )}
        </div>
      )}

      {/* Product Grid / Loading / Error / Empty State */}
      {loading ? (
        showLoadingSkeleton ? (
          <div
            aria-label={`Loading ${resolvedItemLabel}`}
            className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 xl:grid-cols-4"
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="animate-pulse">
                <div className="aspect-[4/5] w-full rounded-xl bg-[#1A1A1A]" />
                <div className="mt-3 h-4 w-3/4 rounded bg-[#1A1A1A]" />
                <div className="mt-2 h-3.5 w-1/3 rounded bg-[#1A1A1A]" />
                <div className="mt-2 h-3 w-1/2 rounded bg-[#151515]" />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-12 text-center text-white/60">
            Loading {resolvedItemLabel}...
          </div>
        )
      ) : error ? (
        <div className="mt-12 rounded-2xl border border-white/10 bg-[#151515] px-6 py-12 text-center">
          <p className="text-base font-medium text-red-400">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className={`mt-4 rounded-md border border-[#FFB400] bg-[#FFB400] px-5 py-2 font-sans text-xs font-semibold text-[#0F0F0F] transition-colors hover:bg-[#FFB400]/90 ${focusRing}`}
            >
              Try Again
            </button>
          )}
        </div>
      ) : itemLists.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-white/10 bg-[#151515] px-6 py-14 text-center">
          <p className="font-display text-2xl font-medium text-[#F9FAFB]">
            {emptyTitle || `No ${resolvedItemLabel} found`}
          </p>
          <p className="mt-1.5 font-sans text-sm text-white/55">
            {emptyDescription || "Try adjusting your search or filters."}
          </p>
          {activeFilters.length > 0 && onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className={`mt-5 rounded-md border border-[#FFB400] px-5 py-2 font-sans text-xs font-semibold text-[#FFB400] transition-colors hover:bg-[#FFB400] hover:text-[#0F0F0F] ${focusRing}`}
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div
          className={
            view === "list"
              ? "mt-6 flex flex-col gap-4"
              : "mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 xl:grid-cols-4"
          }
        >
          {itemLists.map((item) => (
            <ItemCard
              key={`${item.model_type || "item"}-${item.id}`}
              item={item}
              view={view}
              showTypeBadge={showTypeBadge}
            />
          ))}
        </div>
      )}

      {/* Dynamic Pagination Bar */}
      <nav
        aria-label="Pagination"
        className="mt-10 flex items-center justify-center gap-2 font-sans text-sm"
      >
        <button
          type="button"
          onClick={() => onPageChange?.(currentPage - 1)}
          disabled={!catalogData?.previous || currentPage <= 1}
          aria-label="Previous page"
          className={`flex h-9 w-9 items-center justify-center rounded-md border transition-colors duration-150 ${focusRing} ${
            catalogData?.previous && currentPage > 1
              ? "border-white/15 text-white/70 hover:border-[#FFB400] hover:text-[#FFB400]"
              : "cursor-not-allowed border-white/10 text-white/20"
          }`}
        >
          <ChevronLeft size={15} />
        </button>

        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange?.(page)}
            className={`flex h-9 w-9 items-center justify-center rounded-md border transition-colors duration-150 ${focusRing} ${
              page === currentPage
                ? "border-[#FFB400] bg-[#FFB400] font-semibold text-[#0F0F0F]"
                : "border-white/15 text-white/70 hover:border-[#FFB400] hover:text-[#FFB400]"
            }`}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange?.(currentPage + 1)}
          disabled={!catalogData?.next || currentPage >= totalPages}
          aria-label="Next page"
          className={`flex h-9 w-9 items-center justify-center rounded-md border transition-colors duration-150 ${focusRing} ${
            catalogData?.next && currentPage < totalPages
              ? "border-[#FFB400] text-[#FFB400] hover:bg-[#FFB400] hover:text-[#0F0F0F]"
              : "cursor-not-allowed border-white/10 text-white/20"
          }`}
        >
          <ChevronRight size={15} />
        </button>
      </nav>
    </section>
  );
}

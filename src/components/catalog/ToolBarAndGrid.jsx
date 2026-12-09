import {
  ChevronRight,
  ChevronLeft,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
} from "lucide-react";
import { ItemCard } from "../common/ItemCard";
import { useState } from "react";

// ============================================================================
// SECTION 1: Catalog Toolbar & Product Grid
// ============================================================================
// What this does: Displays the product count, Filters trigger, search/sort bar, and grid.
// In simple English: Holds the control bar above the items, including the Filters button
// that tells the parent page to slide open the Filter Products drawer.
export default function ToolbarAndGrid({
  catalogData,
  currentPage,
  loading = false,
  onOpenMobileFilters,
}) {
  const [view, setView] = useState("grid");

  const itemLists = catalogData?.results || [];
  const totalCount = catalogData?.count || 0;
  const pageSize = 12;
  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalCount);

  return (
    <section className="mt-8 flex-1">
      {/* Top Header */}
      <div className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-center sm:justify-between border-white/10">
        <p className="font-sans text-smtext-white/55">
          Showing {startItem} – {endItem} of {totalCount} products
        </p>

        {/* Search Input & Sort Dropdown */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Mobile Filter Trigger Button (shown below lg where desktop sidebar hides) */}
          <button
            type="button"
            onClick={onOpenMobileFilters}
            className="flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-sans text-sm hover:border-[#FFB400] lg:hidden border-white/15 bg-[#1A1A1A] text-white"
          >
            <SlidersHorizontal size={14} className="text-[#FFB400]" />
            <span>Filters</span>
          </button>

          <div className="relative">
            <input
              type="text"
              placeholder="Search catalog..."
              className="w-44 rounded-md border py-1.5 pl-3 pr-8 font-sans text-sm focus:border-[#FFB400] focus:outline-none border-white/15 bg-[#1A1A1A] text-white placeholder:text-white/40"
            />

            <Search
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40"
            />
          </div>

          <label className="flex items-center gap-2 font-sans text-sm text-white/70">
            Sort by:
            <select className="rounded-md border px-3 py-1.5 font-sans text-sm focus:border-[#FFB400] focus:outline-none border-white/15 bg-[#1A1A1A] text-white">
              <option value="">Default Order</option>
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
              // onClick={() => setView("grid")}
              title="Grid View"
              className={`rounded p-1 transition-colors ${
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
              className={`rounded p-1 transition-colors ${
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

      {/* Product Grid / Loading / Empty State */}
      {loading ? (
        <div className="mt-12 text-center text-white/60">
          Loading products...
        </div>
      ) : itemLists.length === 0 ? (
        <div className="mt-12 py-12 text-center">
          <p className="text-lg font-medium text-white/80">No products found</p>
          <p className="mt-1 text-sm text-white/50">
            Try adjusting your search or filters.
          </p>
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
            <ItemCard key={item.id} item={item} view={view} />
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
          disabled={!catalogData?.previous || currentPage === 1}
          aria-label="Previous page"
          className={`flex h-9 w-9 items-center justify-center rounded-md border transition-colors duration-150 ${
            catalogData?.previous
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
            className={`flex h-9 w-9 items-center justify-center rounded-md border transition-colors duration-150 ${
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
          disabled={!catalogData?.next}
          aria-label="Next page"
          className={`flex h-9 w-9 items-center justify-center rounded-md border transition-colors duration-150 ${
            catalogData?.next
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

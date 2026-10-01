"use client";

import Link from "next/link";
import { Leaf, Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { PRICE_BANDS, RATING_BANDS, type ProductFilters } from "@/lib/products";
import type { CategorySubcategory } from "@/services/categoryService";
import type { Category } from "@/types";

const MARK_BASE =
  "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] border-accent text-[11px] text-white";

function Mark({ checked }: { checked: boolean }) {
  return <span className={cn(MARK_BASE, checked ? "bg-accent" : "bg-white")}>{checked ? "✓" : ""}</span>;
}

/** Counts stay hidden until the filter is selected. */
function FilterCount({ checked, value }: { checked: boolean; value: number }) {
  if (!checked) return null;
  return <span className="ml-auto text-[11px] font-bold text-accent-dark">{value}</span>;
}

export interface CategoryFilterCounts {
  /** Exact total products in the category (backend pagination total). */
  all: number;
  price: Record<string, number>;
  rating: Record<number, number>;
  inStock: number;
  onOffer: number;
}

export function CategoryFilters({
  category,
  filters,
  setFilters,
  counts,
  subcategories = [],
  hasRatings = true,
  bare = false,
  activeSubcategoryId = null,
}: {
  category: Category;
  filters: ProductFilters;
  setFilters: (filters: ProductFilters) => void;
  counts: CategoryFilterCounts;
  /** Master-sheet subcategories with exact backend product counts. */
  subcategories?: CategorySubcategory[];
  /** selorg-service has no rating field on real products — hide this block rather than show a dead-end filter. */
  hasRatings?: boolean;
  /** Drop the card chrome when the panel is already inside a surface (the mobile filter sheet). */
  bare?: boolean;
  /** Id of the subcategory being viewed; `null` highlights "All products". */
  activeSubcategoryId?: string | null;
}) {
  const hasFilters =
    filters.prices.length > 0 ||
    filters.inStockOnly ||
    filters.offerOnly ||
    !!filters.minRating;

  const togglePrice = (id: string) => {
    setFilters({
      ...filters,
      prices: filters.prices.includes(id)
        ? filters.prices.filter((p) => p !== id)
        : [...filters.prices, id],
    });
  };

  const categorySegment = encodeURIComponent(category.slug || category.id);
  const allActive = !activeSubcategoryId;
  const navItemClass =
    "flex items-center justify-between gap-[9px] rounded-[9px] px-[9px] py-2 text-left text-[12.5px]";

  return (
    <div className={cn(bare ? "" : "rounded-app border border-line bg-white p-[14px]")}>
      {bare ? null : (
        <div className="flex items-center gap-2 px-1 pb-2.5 text-[14px] font-extrabold">
          <Leaf size={15} className="text-accent-dark" />
          {category.name}
        </div>
      )}

      <div className="mb-[14px] flex flex-col gap-0.5 border-b border-line pb-3">
        <Link
          href={`/category/${categorySegment}`}
          prefetch={false}
          className={cn(
            navItemClass,
            allActive
              ? "bg-accent-tint font-extrabold text-accent-dark"
              : "font-semibold text-ink hover:bg-black/5",
          )}
        >
          All products
        </Link>
        {subcategories.map((sub) => {
          const active = sub.id === activeSubcategoryId;
          return (
            <Link
              key={sub.id}
              href={`/category/${categorySegment}/sub/${encodeURIComponent(sub.slug)}`}
              prefetch={false}
              className={cn(
                navItemClass,
                active
                  ? "bg-accent-tint font-extrabold text-accent-dark"
                  : "font-semibold text-ink hover:bg-black/5",
              )}
            >
              {sub.name}
            </Link>
          );
        })}
      </div>

      <div
        className={cn(
          "mb-[14px] flex items-center px-1",
          bare ? "justify-end" : "justify-between",
        )}
      >
        {bare ? null : <span className="text-[15px] font-extrabold">Filters</span>}
        {hasFilters ? (
          <button
            onClick={() =>
              setFilters({ prices: [], inStockOnly: false, offerOnly: false, minRating: null })
            }
            className="text-[12.5px] font-bold text-warn"
          >
            Clear all
          </button>
        ) : null}
      </div>

      <div className="mb-[18px]">
        <div className="mb-2.5 text-[13px] font-bold">Price</div>
        <div className="flex flex-col gap-2">
          {PRICE_BANDS.map((band) => {
            const checked = filters.prices.includes(band.id);
            return (
              <button
                key={band.id}
                onClick={() => togglePrice(band.id)}
                className={cn(
                  "flex items-center gap-[9px] text-left text-[13px] font-semibold",
                  checked ? "text-accent-dark" : "text-ink",
                )}
              >
                <Mark checked={checked} />
                {band.label}
                <FilterCount checked={checked} value={counts.price[band.id] ?? 0} />
              </button>
            );
          })}
        </div>
      </div>

      {hasRatings ? (
        <div className="mb-[18px] border-t border-line pt-4">
          <div className="mb-2.5 text-[13px] font-bold">Customer rating</div>
          <div className="flex flex-col gap-2">
            {RATING_BANDS.map((r) => {
              const checked = filters.minRating === r;
              return (
                <button
                  key={r}
                  onClick={() => setFilters({ ...filters, minRating: checked ? null : r })}
                  className={cn(
                    "flex items-center gap-[9px] text-[13px] font-semibold",
                    checked ? "text-accent-dark" : "text-ink",
                  )}
                >
                  <Mark checked={checked} />
                  <span className="flex shrink-0 gap-px">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={12}
                        className={i < r ? "fill-star text-star" : "fill-none text-line"}
                      />
                    ))}
                  </span>
                  <span className="whitespace-nowrap">{r} &amp; up</span>
                  <FilterCount checked={checked} value={counts.rating[r] ?? 0} />
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="border-t border-line pt-4">
        <div className="mb-2.5 text-[13px] font-bold">Availability &amp; offers</div>
        <div className="flex flex-col gap-[9px]">
          <button
            onClick={() => setFilters({ ...filters, inStockOnly: !filters.inStockOnly })}
            className="flex items-center gap-[9px] text-[13px] font-semibold"
          >
            <Mark checked={filters.inStockOnly} />
            In stock only
            <FilterCount checked={filters.inStockOnly} value={counts.inStock} />
          </button>
          <button
            onClick={() => setFilters({ ...filters, offerOnly: !filters.offerOnly })}
            className="flex items-center gap-[9px] text-[13px] font-semibold"
          >
            <Mark checked={filters.offerOnly} />
            On offer
            <FilterCount checked={filters.offerOnly} value={counts.onOffer} />
          </button>
        </div>
      </div>
    </div>
  );
}

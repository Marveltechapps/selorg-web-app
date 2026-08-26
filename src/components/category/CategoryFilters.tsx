"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { PRICE_BANDS, RATING_BANDS, type ProductFilters } from "@/lib/products";
import type { Category } from "@/types";

export function CategoryFilters({
  category,
  filters,
  setFilters,
}: {
  category: Category;
  filters: ProductFilters;
  setFilters: (filters: ProductFilters) => void;
}) {
  const hasFilters =
    !!filters.subcat ||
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

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-4">
      <div className="flex items-center justify-between">
        <span className="text-[15px] font-extrabold">Filters</span>
        {hasFilters ? (
          <button
            onClick={() =>
              setFilters({ subcat: null, prices: [], inStockOnly: false, offerOnly: false, minRating: null })
            }
            className="text-[12.5px] font-bold text-warn"
          >
            Clear all
          </button>
        ) : null}
      </div>

      <div>
        <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-muted">
          Subcategory
        </h4>
        <div className="flex flex-col gap-1">
          {category.subs.map((sub) => (
            <button
              key={sub}
              onClick={() => setFilters({ ...filters, subcat: filters.subcat === sub ? null : sub })}
              className={cn(
                "rounded-lg px-2.5 py-1.5 text-left text-[13px] font-semibold",
                filters.subcat === sub ? "bg-accent-tint text-accent-dark" : "hover:bg-black/5",
              )}
            >
              {sub}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-muted">Price</h4>
        <div className="flex flex-col gap-1.5">
          {PRICE_BANDS.map((band) => (
            <label key={band.id} className="flex items-center gap-2 text-[13px] font-semibold">
              <input
                type="checkbox"
                checked={filters.prices.includes(band.id)}
                onChange={() => togglePrice(band.id)}
                className="h-4 w-4 accent-[#5E8C3A]"
              />
              {band.label}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-muted">
          Customer Rating
        </h4>
        <div className="flex flex-col gap-1.5">
          {RATING_BANDS.map((r) => (
            <button
              key={r}
              onClick={() => setFilters({ ...filters, minRating: filters.minRating === r ? null : r })}
              className={cn(
                "flex items-center gap-1 rounded-lg px-1 py-1 text-[13px] font-semibold",
                filters.minRating === r ? "text-accent-dark" : "text-ink",
              )}
            >
              {Array.from({ length: r }).map((_, i) => (
                <Star key={i} size={13} className="fill-star text-star" />
              ))}
              &amp; up
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 text-[13px] font-semibold">
        <input
          type="checkbox"
          checked={filters.inStockOnly}
          onChange={() => setFilters({ ...filters, inStockOnly: !filters.inStockOnly })}
          className="h-4 w-4 accent-[#5E8C3A]"
        />
        In stock only
      </label>
      <label className="flex items-center gap-2 text-[13px] font-semibold">
        <input
          type="checkbox"
          checked={filters.offerOnly}
          onChange={() => setFilters({ ...filters, offerOnly: !filters.offerOnly })}
          className="h-4 w-4 accent-[#5E8C3A]"
        />
        On offer
      </label>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Leaf, PackageX } from "lucide-react";
import { useCategoryLoading } from "@/hooks/useCategoryLoading";
import { Select } from "@/components/ui/Select";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductCardSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { CategoryFilters } from "@/components/category/CategoryFilters";
import { CategoryRightRail } from "@/components/category/CategoryRightRail";
import { filterProducts, sortProducts, PRICE_BANDS, RATING_BANDS, type ProductFilters } from "@/lib/products";
import { SORT_OPTIONS, type SortOptionId } from "@/lib/constants";
import type { Category, Product } from "@/types";

const EMPTY_FILTERS: ProductFilters = {
  subcat: null,
  prices: [],
  inStockOnly: false,
  offerOnly: false,
  minRating: null,
};

export function CategoryClient({
  category,
  products,
}: {
  category: Category;
  products: Product[];
}) {
  const [filters, setFilters] = useState<ProductFilters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortOptionId>("popular");
  const loading = useCategoryLoading(category.id, filters, sort);

  const list = useMemo(
    () => sortProducts(filterProducts(products, filters), sort),
    [filters, products, sort],
  );

  const counts = useMemo(() => {
    const subcat: Record<string, number> = {};
    for (const p of products) subcat[p.sub] = (subcat[p.sub] ?? 0) + 1;

    const price: Record<string, number> = {};
    for (const band of PRICE_BANDS) {
      price[band.id] = products.filter((p) => band.test(p.price)).length;
    }

    const rating: Record<number, number> = {};
    for (const r of RATING_BANDS) {
      rating[r] = products.filter((p) => p.rating >= r).length;
    }

    return {
      all: products.length,
      subcat,
      price,
      rating,
      inStock: products.filter((p) => p.stock).length,
      onOffer: products.filter((p) => p.discount > 0).length,
    };
  }, [products]);

  return (
    <div className="mx-auto w-full max-w-[1680px] px-[15px] pt-5 pb-14 sm:px-[34px]">
      <div className="mb-3 text-[12.5px] text-muted">
        <Link href="/" className="cursor-pointer">
          Home
        </Link>{" "}
        <span className="opacity-50">/</span> <b className="text-ink">{category.name}</b>
      </div>

      <div className="mb-[18px] flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h1 className="font-sans text-[28px] font-extrabold tracking-[-0.7px]">{category.name}</h1>
          <div className="mt-0.5 text-[13px] text-muted">
            {products.length} products &middot; Delivered in 12 minutes
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-muted">Sort by</span>
          <Select value={sort} onChange={(e) => setSort(e.target.value as SortOptionId)}>
            {SORT_OPTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-[26px] lg:grid-cols-[238px_1fr] xl:grid-cols-[238px_1fr_280px]">
        <CategoryFilters category={category} filters={filters} setFilters={setFilters} counts={counts} />

        <div className="min-w-0">
          <div className="relative mb-[18px] flex min-h-[210px] items-stretch overflow-hidden rounded-[16px]">
            <Image
              src={category.photo}
              alt={category.name}
              fill
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(95deg,rgba(24,38,12,.93) 0%,rgba(24,38,12,.78) 42%,rgba(24,38,12,.18) 72%,rgba(24,38,12,.05) 100%)",
              }}
            />
            <div className="relative flex max-w-[620px] flex-col justify-center gap-0.5 px-[30px] py-7 text-white">
              <div className="flex items-center gap-[7px] text-[11.5px] font-extrabold tracking-[1.4px] opacity-90">
                <Leaf size={13} /> 100% CERTIFIED ORGANIC
              </div>
              <div className="font-sans text-[clamp(28px,3.4vw,40px)] font-extrabold leading-[1.03] tracking-[-1.2px]">
                {category.name}
              </div>
              <div className="mt-2 max-w-[430px] text-sm leading-[1.5] opacity-95">
                Handpicked, quality-checked and delivered to your door in 12 minutes.
              </div>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <span className="rounded-[20px] bg-white px-[15px] py-2 text-[12.5px] font-extrabold text-accent-dark">
                  {products.length} products
                </span>
                <span className="rounded-[20px] border border-white/30 bg-white/[.18] px-[15px] py-2 text-[12.5px] font-bold text-white">
                  Free delivery over ₹199
                </span>
                <span className="rounded-[20px] border border-white/30 bg-white/[.18] px-[15px] py-2 text-[12.5px] font-bold text-white">
                  Farm fresh daily
                </span>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-[11px] sm:grid-cols-[repeat(auto-fill,minmax(196px,1fr))] sm:gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : list.length === 0 ? (
            <EmptyState
              icon={PackageX}
              title="No products match your filters"
              subtitle="Try removing a filter or two."
              action={
                hasActiveFilters(filters) ? (
                  <button
                    onClick={() => setFilters(EMPTY_FILTERS)}
                    className="rounded-xl bg-accent px-[22px] py-[11px] text-sm font-bold text-white"
                  >
                    Clear filters
                  </button>
                ) : undefined
              }
            />
          ) : (
            <ProductGrid products={list} />
          )}
        </div>

        <CategoryRightRail />
      </div>
    </div>
  );
}

function hasActiveFilters(filters: ProductFilters) {
  return (
    !!filters.subcat ||
    filters.prices.length > 0 ||
    filters.inStockOnly ||
    filters.offerOnly ||
    !!filters.minRating
  );
}

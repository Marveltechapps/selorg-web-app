"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useCategoryLoading } from "@/hooks/useCategoryLoading";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Select } from "@/components/ui/Select";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductCardSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { CategoryFilters } from "@/components/category/CategoryFilters";
import { CategoryRightRail } from "@/components/category/CategoryRightRail";
import { filterProducts, sortProducts, type ProductFilters } from "@/lib/products";
import { SORT_OPTIONS, type SortOptionId } from "@/lib/constants";
import { PackageX } from "lucide-react";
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

  return (
    <div className="mx-auto w-full max-w-[1680px] px-4 py-6 sm:px-8">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: category.name }]} />

      <div className="relative mt-4 mb-6 flex items-center gap-4 overflow-hidden rounded-2xl p-6 text-white sm:p-8" style={{ background: category.bg, color: "#1b1d17" }}>
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-white sm:h-20 sm:w-20">
          <Image src={category.photo} alt={category.name} fill sizes="80px" className="object-cover" />
        </div>
        <div>
          <h1 className="font-sans text-2xl font-extrabold sm:text-3xl">{category.name}</h1>
          <p className="text-sm opacity-80">{products.length} products</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[238px_1fr] xl:grid-cols-[238px_1fr_280px]">
        <CategoryFilters category={category} filters={filters} setFilters={setFilters} />

        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-muted">{list.length} results</span>
            <Select value={sort} onChange={(e) => setSort(e.target.value as SortOptionId)}>
              {SORT_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </Select>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : list.length === 0 ? (
            <EmptyState
              icon={PackageX}
              title="No products match your filters"
              subtitle="Try adjusting or clearing your filters to see more results."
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

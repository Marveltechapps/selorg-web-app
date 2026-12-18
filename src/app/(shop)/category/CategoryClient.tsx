"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Leaf, PackageX, SlidersHorizontal } from "lucide-react";
import { Select } from "@/components/ui/Select";
import { ProductGrid } from "@/components/product/ProductGrid";
import { EmptyState } from "@/components/ui/EmptyState";
import { CategoryFilters } from "@/components/category/CategoryFilters";
import { CategoryRightRail } from "@/components/category/CategoryRightRail";
import { BannerVideoButton } from "@/components/category/BannerVideoButton";
import { Modal } from "@/components/ui/Modal";
import { SafeRemoteImage } from "@/components/ui/SafeRemoteImage";
import { CleanFoodBadges } from "@/components/brand/CleanFood";
import { useAppConfig } from "@/context/AppConfigContext";
import { useDelivery } from "@/context/DeliveryContext";
import {
  filterProducts,
  sortProducts,
  PRICE_BANDS,
  RATING_BANDS,
  type ProductFilters,
} from "@/lib/products";
import { SORT_OPTIONS, type SortOptionId } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import {
  categoryService,
  type CategoryFilterCounts,
  type CategorySubcategory,
} from "@/services/categoryService";
import type { Category, Product } from "@/types";

const EMPTY_FILTERS: ProductFilters = {
  prices: [],
  inStockOnly: false,
  offerOnly: false,
  minRating: null,
};

const PAGE_LIMIT = 50;

/** Subcategory product lists that should open straight on the products, with no banner. */
const HIDE_ALL_SUBCATEGORY_BANNERS = new Set(["tea-breakfast", "dairy-products"]);
const HIDE_SUBCATEGORY_BANNER = new Set([
  "dry-powder-mix/fruits-mix",
  "dry-powder-mix/vegetables-mix",
  "groceries-kitchen/salt-sugar-jaggery",
  "groceries-kitchen/paste",
  "groceries-kitchen/vermecelli",
  "millet-mandi/millet-flours",
  "millet-mandi/millet-noodles-pasta",
  "millet-mandi/sprouts",
  "rice-mandi/boiled-rice",
  "rice-mandi/basmathi-seeraga-samba-rice",
  "rice-mandi/red-rice-brown-rice",
  "rice-mandi/kerala-rice-broken-rice",
  "rice-mandi/rice-essentials-others",
]);

function hideSubcategoryBanner(categorySlug: string, subcategorySlug: string): boolean {
  const category = categorySlug.trim().toLowerCase();
  const sub = subcategorySlug.trim().toLowerCase();
  if (!category || !sub) return false;
  return HIDE_ALL_SUBCATEGORY_BANNERS.has(category) || HIDE_SUBCATEGORY_BANNER.has(`${category}/${sub}`);
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

function dedupeById(items: Product[]): Product[] {
  const seen = new Set<string>();
  const out: Product[] = [];
  for (const p of items) {
    if (!p.id || seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
  }
  return out;
}

export function CategoryClient({
  category,
  products: initialProducts,
  subcategories = [],
  pagination,
  filterCounts,
  subcategory = null,
}: {
  category: Category;
  /** First page of products, fetched server-side from the Master Sheet catalog. */
  products: Product[];
  /** Master-sheet subcategories with exact backend-computed product counts. */
  subcategories?: CategorySubcategory[];
  /** Backend pagination for the current (category or subcategory) product list. */
  pagination: Pagination;
  /** Full-catalog price / stock / offer counts. Absent on older payloads. */
  filterCounts?: CategoryFilterCounts;
  /** When set, this listing is a subcategory using the same category chrome. */
  subcategory?: CategorySubcategory | null;
}) {
  const [filters, setFilters] = useState<ProductFilters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortOptionId>("popular");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [extraProducts, setExtraProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(pagination.page);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const { pricing, pricingPending } = useAppConfig();
  const { promiseText } = useDelivery();
  const etaLine = promiseText ? `Delivered in ${promiseText}` : "Fast delivery";

  const products = useMemo(
    () => dedupeById([...initialProducts, ...extraProducts]),
    [initialProducts, extraProducts],
  );

  const list = useMemo(
    () => sortProducts(filterProducts(products, filters), sort),
    [filters, products, sort],
  );

  const hasRatings = useMemo(() => {
    const facet = filterCounts?.rating;
    if (facet && Object.values(facet).some((n) => n > 0)) return true;
    return products.some((p) => p.rating != null);
  }, [filterCounts, products]);

  const activeFilterCount =
    filters.prices.length +
    (filters.inStockOnly ? 1 : 0) +
    (filters.offerOnly ? 1 : 0) +
    (filters.minRating ? 1 : 0);

  const hasMore = page < pagination.totalPages;

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setLoadMoreError(false);
    try {
      const next = await categoryService.getBySlug(
        category.slug || category.id,
        {
          subcategory: subcategory?.slug,
          page: page + 1,
          limit: PAGE_LIMIT,
          sort: "sortOrder",
        },
      );
      setExtraProducts((prev) => [...prev, ...next.products]);
      setPage(next.pagination.page);
    } catch {
      setLoadMoreError(true);
    } finally {
      setLoadingMore(false);
    }
  }

  const categorySegment = encodeURIComponent(category.slug || category.id);
  const categoryHref = `/category/${categorySegment}`;
  const title = category.name;
  const showBanner = !hideSubcategoryBanner(category.slug || "", subcategory?.slug || "");
  const bannerImage = (
    subcategory?.bannerImage ||
    subcategory?.imageUrl ||
    category.photo ||
    ""
  ).trim();
  const categoryProductTotal = useMemo(() => {
    if (!subcategory) return pagination.total;
    const fromSubs = subcategories.reduce(
      (n, s) => n + (s.productCount || 0),
      0,
    );
    return fromSubs > 0 ? fromSubs : pagination.total;
  }, [subcategory, subcategories, pagination.total]);

  const counts = useMemo(() => {
    const price: Record<string, number> = {};
    for (const band of PRICE_BANDS) {
      price[band.id] = filterCounts?.price[band.id] ?? products.filter((p) => band.test(p.price)).length;
    }

    const rating: Record<number, number> = {};
    for (const r of RATING_BANDS) {
      const fromApi = filterCounts?.rating?.[String(r)];
      rating[r] = fromApi ?? products.filter((p) => (p.rating ?? 0) >= r).length;
    }

    return {
      all: categoryProductTotal,
      price,
      rating,
      inStock: filterCounts?.inStock ?? products.filter((p) => p.stock).length,
      onOffer: filterCounts?.onOffer ?? products.filter((p) => p.discount > 0).length,
    };
  }, [products, categoryProductTotal, filterCounts]);

  return (
    <div className="wrap pb-14 pt-5">
      <div className="mb-3 text-[12.5px] text-muted">
        <Link href="/" className="cursor-pointer">
          Home
        </Link>{" "}
        <span className="opacity-50">/</span>{" "}
        <b className="text-ink">{category.name}</b>
      </div>

      <div className="mb-[18px] flex flex-wrap items-center justify-between gap-2.5">
        <div className="text-[13px] text-muted">
          {pagination.total} products &middot; {etaLine}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFiltersOpen(true)}
            className="flex h-[42px] items-center gap-2 rounded-[11px] border-[1.5px] border-line bg-white px-3.5 text-[13.5px] font-bold min-[941px]:hidden"
          >
            <SlidersHorizontal size={15} className="text-accent-dark" />
            Filters
            {activeFilterCount > 0 ? (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-extrabold text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </button>
          <span className="hidden text-[13px] font-semibold text-muted xs:inline">
            Sort by
          </span>
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOptionId)}
          >
            {SORT_OPTIONS.filter((s) => hasRatings || s.id !== "rating").map(
              (s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ),
            )}
          </Select>
        </div>
      </div>

      {/* `.catShell` from the design source: 210px sidebar from 941px, 252px + a
          320px right rail from 1221px. This was using `.listing`'s 238px at both. */}
      <div className="grid grid-cols-1 items-start gap-[22px] min-[941px]:grid-cols-[210px_minmax(0,1fr)] min-[1221px]:grid-cols-[252px_minmax(0,1fr)_320px] min-[1221px]:gap-[26px]">
        <div className="no-scrollbar hidden min-[941px]:sticky min-[941px]:top-4 min-[941px]:block min-[941px]:max-h-[calc(100dvh-6rem)] min-[941px]:self-start min-[941px]:overflow-y-auto">
          <CategoryFilters
            category={category}
            filters={filters}
            setFilters={setFilters}
            counts={counts}
            subcategories={subcategories}
            hasRatings={hasRatings}
            activeSubcategoryId={subcategory?.id ?? null}
          />
        </div>

        <div className="min-w-0">
          {showBanner ? (
          <div className="relative mb-[18px] flex min-h-[210px] items-stretch overflow-hidden rounded-[16px] bg-[#eef4e6]">
            <SafeRemoteImage
              src={bannerImage || undefined}
              alt={title}
              fill
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover"
              fallbackClassName="object-contain opacity-40 p-10"
              priority
            />
            {subcategory ? null : (
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(95deg,rgba(24,38,12,.93) 0%,rgba(24,38,12,.78) 42%,rgba(24,38,12,.18) 72%,rgba(24,38,12,.05) 100%)",
                }}
              />
            )}
            {subcategory ? null : (
              <div className="relative flex max-w-[620px] flex-col justify-center gap-0.5 px-[30px] py-7 text-white">
                <div className="flex items-center gap-[7px] text-[11.5px] font-extrabold tracking-[1.4px] opacity-90">
                  <Leaf size={13} /> 100% CERTIFIED ORGANIC
                </div>
                <div className="font-sans text-[clamp(28px,3.4vw,40px)] font-extrabold leading-[1.03] tracking-[-1.2px]">
                  {title}
                </div>
                <div className="mt-2 max-w-[430px] text-sm leading-[1.5] opacity-95">
                  Handpicked, quality-checked and delivered to your door
                  {promiseText ? ` in ${promiseText}` : " fast"}.
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-[11.5px] font-extrabold tracking-[.6px] opacity-90">
                    CLEAN FOOD:
                  </span>
                  <CleanFoodBadges
                    tone="onImage"
                    size="sm"
                    className="gap-1.5"
                  />
                </div>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <span className="rounded-[20px] bg-white px-[15px] py-2 text-[12.5px] font-extrabold text-accent-dark">
                    {pagination.total} products
                  </span>
                  <span className="rounded-[20px] border border-white/30 bg-white/[.18] px-[15px] py-2 text-[12.5px] font-bold text-white">
                    {pricingPending
                      ? "Free delivery"
                      : `Free delivery over ${formatMoney(pricing.freeDeliveryThreshold)}`}
                  </span>
                  <span className="rounded-[20px] border border-white/30 bg-white/[.18] px-[15px] py-2 text-[12.5px] font-bold text-white">
                    Farm fresh daily
                  </span>
                </div>
              </div>
            )}
          </div>
          ) : null}

          {subcategory && (subcategory.youtubeUrl || subcategory.bannerVideo) ? (
            <div className="mb-[18px] w-full">
              <BannerVideoButton
                youtubeUrl={subcategory.youtubeUrl}
                videoUrl={subcategory.bannerVideo}
                title={subcategory.name}
                playback={subcategory.videoPlayback}
              />
            </div>
          ) : null}

          {list.length === 0 ? (
            <EmptyState
              icon={PackageX}
              title={
                hasActiveFilters(filters)
                  ? "No products match your filters"
                  : subcategory
                    ? "No products in this subcategory yet"
                    : "No products in this category yet"
              }
              subtitle={
                hasActiveFilters(filters)
                  ? "Try removing a filter or two."
                  : "Please check back soon — new stock is added regularly."
              }
              action={
                hasActiveFilters(filters) ? (
                  <button
                    onClick={() => setFilters(EMPTY_FILTERS)}
                    className="rounded-xl bg-accent px-[22px] py-[11px] text-sm font-bold text-white"
                  >
                    Clear filters
                  </button>
                ) : subcategory ? (
                  <Link
                    href={categoryHref}
                    className="rounded-xl bg-accent px-[22px] py-[11px] text-sm font-bold text-white"
                  >
                    Browse all {category.name}
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <>
              <ProductGrid products={list} variant="full" />
              {hasMore ? (
                <div className="mt-6 flex flex-col items-center gap-2">
                  <button
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="rounded-xl border-[1.5px] border-accent bg-white px-8 py-3 text-sm font-extrabold text-accent-dark transition-colors hover:bg-accent-tint disabled:opacity-60"
                  >
                    {loadingMore
                      ? "Loading…"
                      : `Load more (${pagination.total - products.length} remaining)`}
                  </button>
                  {loadMoreError ? (
                    <p className="text-[12.5px] font-semibold text-warn">
                      Couldn&apos;t load more products. Please try again.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </>
          )}
        </div>

        <CategoryRightRail />
      </div>

      <Modal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters"
        className="no-scrollbar max-h-[85vh] overflow-y-auto"
      >
        <div>
          <CategoryFilters
            bare
            category={category}
            filters={filters}
            setFilters={setFilters}
            counts={counts}
            subcategories={subcategories}
            hasRatings={hasRatings}
            activeSubcategoryId={subcategory?.id ?? null}
          />
          <button
            onClick={() => setFiltersOpen(false)}
            className="mt-4 h-[50px] w-full rounded-[13px] bg-accent text-[15px] font-extrabold text-white"
          >
            Show {list.length} products
          </button>
        </div>
      </Modal>
    </div>
  );
}

function hasActiveFilters(filters: ProductFilters) {
  return (
    filters.prices.length > 0 ||
    filters.inStockOnly ||
    filters.offerOnly ||
    !!filters.minRating
  );
}

import type { Product } from "@/types";
import type { SortOptionId } from "./constants";
import { PRODUCTS } from "./data/catalog";

export interface DecoratedProduct extends Product {
  qty: number;
  inCart: boolean;
  canAdd: boolean;
  oos: boolean;
  hasDiscount: boolean;
  showOnly: boolean;
}

/** Mirrors the source `decorate(product)` — note `only` is a display flag only, never a hard cap. */
export function decorateProduct(
  product: Product,
  cartQty: number,
): DecoratedProduct {
  const qty = cartQty || 0;
  const oos = !product.stock;
  return {
    ...product,
    qty,
    inCart: qty > 0 && product.stock,
    canAdd: qty === 0 && product.stock,
    oos,
    hasDiscount: product.discount > 0,
    showOnly: product.stock && product.only > 0,
  };
}

export function getProductById(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function getProductsByCategory(categoryId: string): Product[] {
  return PRODUCTS.filter((p) => p.cat === categoryId);
}

export function getRelatedProducts(product: Product, limit = 8): Product[] {
  return PRODUCTS.filter(
    (p) => p.cat === product.cat && p.id !== product.id,
  ).slice(0, limit);
}

export function getBestsellers(limit = 12): Product[] {
  return PRODUCTS.filter((p) => p.best).slice(0, limit);
}

export function getFlashDeals(limit = 12): Product[] {
  return [...PRODUCTS]
    .filter((p) => p.discount > 0)
    .sort((a, b) => b.discount - a.discount)
    .slice(0, limit);
}

export function searchProducts(query: string): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return PRODUCTS.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.cat.toLowerCase().includes(q) ||
      p.sub.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q),
  );
}

export interface ProductFilters {
  subcat: string | null;
  prices: string[];
  inStockOnly: boolean;
  offerOnly: boolean;
  minRating: number | null;
}

export const PRICE_BANDS = [
  { id: "under50", label: "Under ₹50", test: (p: number) => p < 50 },
  { id: "50to150", label: "₹50 – ₹150", test: (p: number) => p >= 50 && p <= 150 },
  { id: "150to300", label: "₹150 – ₹300", test: (p: number) => p > 150 && p <= 300 },
  { id: "above300", label: "Above ₹300", test: (p: number) => p > 300 },
];

export const RATING_BANDS = [4, 3, 2] as const;

export function filterProducts(
  products: Product[],
  filters: Partial<ProductFilters>,
): Product[] {
  let list = products;
  if (filters.subcat) {
    list = list.filter((p) => p.sub === filters.subcat);
  }
  if (filters.prices && filters.prices.length > 0) {
    const bands = PRICE_BANDS.filter((b) => filters.prices!.includes(b.id));
    list = list.filter((p) => bands.some((b) => b.test(p.price)));
  }
  if (filters.inStockOnly) {
    list = list.filter((p) => p.stock);
  }
  if (filters.offerOnly) {
    list = list.filter((p) => p.discount > 0);
  }
  if (filters.minRating) {
    list = list.filter((p) => p.rating >= filters.minRating!);
  }
  return list;
}

export function sortProducts(products: Product[], sort: SortOptionId): Product[] {
  const list = [...products];
  switch (sort) {
    case "price-asc":
      return list.sort((a, b) => a.price - b.price);
    case "price-desc":
      return list.sort((a, b) => b.price - a.price);
    case "rating":
      return list.sort((a, b) => b.rating - a.rating);
    case "discount":
      return list.sort((a, b) => b.discount - a.discount);
    case "popular":
    default:
      return list.sort((a, b) => b.sold - a.sold);
  }
}

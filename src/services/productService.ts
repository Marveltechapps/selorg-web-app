import { CATEGORIES, PRODUCTS } from "@/lib/data/catalog";
import {
  getBestsellers,
  getFlashDeals,
  getProductById,
  getProductsByCategory,
  getRelatedProducts,
  searchProducts,
} from "@/lib/products";
import type { Category, Product } from "@/types";

/**
 * Thin async-shaped wrappers around the static catalog so pages/hooks call a
 * consistent "service" boundary that can later be swapped for real HTTP calls
 * without touching component code.
 */
export const productService = {
  getAll(): Promise<Product[]> {
    return Promise.resolve(PRODUCTS);
  },
  getById(id: string): Promise<Product | undefined> {
    return Promise.resolve(getProductById(id));
  },
  getByCategory(categoryId: string): Promise<Product[]> {
    return Promise.resolve(getProductsByCategory(categoryId));
  },
  getRelated(product: Product, limit = 8): Promise<Product[]> {
    return Promise.resolve(getRelatedProducts(product, limit));
  },
  getBestsellers(limit = 12): Promise<Product[]> {
    return Promise.resolve(getBestsellers(limit));
  },
  getFlashDeals(limit = 12): Promise<Product[]> {
    return Promise.resolve(getFlashDeals(limit));
  },
  search(query: string): Promise<Product[]> {
    return Promise.resolve(searchProducts(query));
  },
  getCategories(): Promise<Category[]> {
    return Promise.resolve(CATEGORIES);
  },
  getCategoryById(id: string): Promise<Category | undefined> {
    return Promise.resolve(CATEGORIES.find((c) => c.id === id));
  },
};

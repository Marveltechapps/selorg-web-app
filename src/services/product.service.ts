import { apiFetch } from './api'
import type { ProductDetail, ProductSummary, ProductVariant } from '@/types'

export interface ProductDetailResult {
  product: ProductDetail
  variants: ProductVariant[]
  relatedProducts: ProductSummary[]
}

/**
 * getProductDetail's relatedProducts come from raw Product documents (keyed by
 * `_id`), unlike the category-listing endpoint which remaps to `id` — normalize
 * here so every ProductSummary consumed by the UI has a stable `id`.
 */
interface RawRelatedProduct extends Omit<ProductSummary, 'id'> {
  id?: string
  _id?: string
}

export async function getProductDetail(id: string): Promise<ProductDetailResult> {
  const res = await apiFetch<{
    success: true
    data: { product: ProductDetail; variants: ProductVariant[]; relatedProducts: RawRelatedProduct[] }
  }>(`/products/${encodeURIComponent(id)}`)
  return {
    ...res.data,
    relatedProducts: res.data.relatedProducts.map((p) => ({ ...p, id: (p.id || p._id) as string })),
  }
}

export interface SearchMeta {
  total: number
  page: number
  limit: number
  totalPages: number
}

export function searchProducts(
  q: string,
  page = 1,
  limit = 20,
): Promise<{ products: ProductSummary[]; meta: SearchMeta }> {
  const qs = new URLSearchParams({ q, page: String(page), limit: String(limit) })
  return apiFetch<{ success: true; data: ProductSummary[]; meta: SearchMeta }>(
    `/products/search?${qs.toString()}`,
  ).then((r) => ({ products: r.data, meta: r.meta }))
}

export interface SearchSuggestion {
  _id: string
  name: string
  imageUrl?: string | null
  price?: number
}

export function searchSuggestions(q: string): Promise<SearchSuggestion[]> {
  if (q.trim().length < 1) return Promise.resolve([])
  return apiFetch<{ success: true; data: SearchSuggestion[] }>(
    `/products/search/suggestions?q=${encodeURIComponent(q)}`,
  ).then((r) => r.data)
}

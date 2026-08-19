import { apiFetch } from './api'
import type { Category, ProductSummary, SubCategory } from '@/types'

export function getCategories(): Promise<Category[]> {
  return apiFetch<{ success: true; data: Category[] }>('/categories').then((r) => r.data)
}

export interface CategoryProductsParams {
  page?: number
  limit?: number
  sort?: 'sortOrder' | 'price_asc' | 'price_desc' | 'name_asc' | 'newest'
  subcategory?: string
  inStock?: boolean
}

export interface CategoryProductsResult {
  category: { _id: string; name: string; slug: string; imageUrl: string; emoji: string }
  subcategories: SubCategory[]
  products: ProductSummary[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export function getCategoryProducts(
  slug: string,
  params: CategoryProductsParams = {},
): Promise<CategoryProductsResult> {
  const qs = new URLSearchParams()
  if (params.page) qs.set('page', String(params.page))
  if (params.limit) qs.set('limit', String(params.limit))
  if (params.sort) qs.set('sort', params.sort)
  if (params.subcategory) qs.set('subcategory', params.subcategory)
  if (params.inStock) qs.set('inStock', 'true')
  const qsStr = qs.toString()
  return apiFetch<{ success: true; data: CategoryProductsResult }>(
    `/categories/${encodeURIComponent(slug)}/products${qsStr ? `?${qsStr}` : ''}`,
  ).then((r) => r.data)
}

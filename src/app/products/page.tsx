import Link from 'next/link'
import { getCategories, getCategoryProducts } from '@/services/category.service'
import { searchProducts } from '@/services/product.service'
import { ProductCard } from '@/components/product/ProductCard'
import type { Category, ProductSummary } from '@/types'

interface Props {
  searchParams: Promise<{ category?: string; q?: string }>
}

export default async function ProductsPage({ searchParams }: Props) {
  const { category, q } = await searchParams

  let categories: Category[] = []
  let products: ProductSummary[] = []
  let error: string | null = null
  let activeCategory = category

  try {
    categories = await getCategories()
    if (!activeCategory && !q) activeCategory = categories[0]?.slug

    if (q && q.trim().length >= 2) {
      products = (await searchProducts(q.trim())).products
    } else if (activeCategory) {
      products = (await getCategoryProducts(activeCategory)).products
    }
  } catch {
    error = 'Could not load products right now. Please try again shortly.'
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold text-stone-900">{q ? `Results for "${q}"` : 'Shop'}</h1>

      {categories.length > 0 && !q && (
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/products?category=${c.slug}`}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                activeCategory === c.slug
                  ? 'border-green-700 bg-green-700 text-white'
                  : 'border-stone-300 text-stone-700 hover:border-green-600'
              }`}
            >
              {c.name}
            </Link>
          ))}
        </div>
      )}

      {error && <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {!error && products.length === 0 && (
        <p className="mt-8 text-sm text-stone-500">No products found.</p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  )
}

import Link from 'next/link'
import Image from 'next/image'
import { getCategories, getCategoryProducts } from '@/services/category.service'
import { ProductCard } from '@/components/product/ProductCard'
import type { Category, ProductSummary } from '@/types'

async function loadHomeData(): Promise<{ categories: Category[]; featured: ProductSummary[]; error: string | null }> {
  try {
    const categories = await getCategories()
    const featured = categories[0]
      ? (await getCategoryProducts(categories[0].slug, { limit: 8 })).products
      : []
    return { categories, featured, error: null }
  } catch {
    return { categories: [], featured: [], error: 'Could not reach Selorg right now. Please try again shortly.' }
  }
}

export default async function HomePage() {
  const { categories, featured, error } = await loadHomeData()

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <section className="rounded-2xl bg-green-50 px-6 py-12 text-center">
        <h1 className="text-3xl font-bold text-stone-900 sm:text-4xl">Fresh groceries, delivered fast</h1>
        <p className="mx-auto mt-3 max-w-xl text-stone-600">
          Farm-fresh produce, pantry staples, and everyday essentials — right to your door.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-lg bg-green-700 px-6 py-2.5 font-medium text-white transition hover:bg-green-800"
        >
          Start shopping
        </Link>
      </section>

      {error && <p className="mt-8 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {categories.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-semibold text-stone-900">Shop by category</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-6">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/products?category=${category.slug}`}
                className="flex flex-col items-center gap-2 rounded-xl border border-stone-200 p-4 text-center transition hover:border-green-600 hover:bg-green-50"
              >
                <div className="relative h-14 w-14 overflow-hidden rounded-full bg-stone-100">
                  {category.cardImageUrl || category.imageUrl ? (
                    <Image
                      src={category.cardImageUrl || category.imageUrl}
                      alt={category.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-2xl">{category.emoji}</span>
                  )}
                </div>
                <span className="text-xs font-medium text-stone-700">{category.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-semibold text-stone-900">Popular right now</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

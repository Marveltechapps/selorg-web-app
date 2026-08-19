import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getProductDetail } from '@/services/product.service'
import { ProductBuyBox } from '@/components/product/ProductBuyBox'
import { ProductCard } from '@/components/product/ProductCard'

interface Props {
  params: Promise<{ id: string }>
}

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params

  let data
  try {
    data = await getProductDetail(id)
  } catch {
    notFound()
  }

  const { product, variants, relatedProducts } = data
  if (product.isActive === false) notFound()

  const image = product.imageUrl || product.images?.[0]

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-stone-100">
          {image ? (
            <Image src={image} alt={product.name} fill sizes="(min-width: 768px) 40vw, 90vw" className="object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-stone-400">No image</div>
          )}
        </div>

        <div>
          <h1 className="text-2xl font-bold text-stone-900">{product.name}</h1>
          {product.size && <p className="mt-1 text-sm text-stone-500">{product.size}</p>}

          <div className="mt-6">
            <ProductBuyBox product={product} variants={variants} />
          </div>

          {product.description && (
            <div className="mt-8 border-t border-stone-200 pt-6">
              <h2 className="font-semibold text-stone-900">About this product</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-stone-600">{product.description}</p>
            </div>
          )}
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-semibold text-stone-900">You may also like</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

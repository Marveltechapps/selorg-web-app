import Image from 'next/image'
import Link from 'next/link'
import { formatPrice } from '@/lib/format'
import type { ProductSummary } from '@/types'

export function ProductCard({ product }: { product: ProductSummary }) {
  const image = product.cardImageUrl || product.imageUrl || product.thumbnailUrl
  const hasDiscount = !!product.mrp && product.mrp > product.price

  return (
    <Link
      href={`/products/${product.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:shadow-md"
    >
      <div className="relative aspect-square w-full bg-stone-100">
        {image ? (
          <Image
            src={image}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 20vw, 45vw"
            className="object-cover transition group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-stone-400">No image</div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="line-clamp-2 text-sm font-medium text-stone-800">{product.name}</p>
        {product.size && <p className="text-xs text-stone-500">{product.size}</p>}
        <div className="mt-auto flex items-baseline gap-2 pt-1">
          <span className="text-sm font-semibold text-stone-900">{formatPrice(product.price)}</span>
          {hasDiscount && (
            <span className="text-xs text-stone-400 line-through">{formatPrice(product.mrp as number)}</span>
          )}
        </div>
      </div>
    </Link>
  )
}

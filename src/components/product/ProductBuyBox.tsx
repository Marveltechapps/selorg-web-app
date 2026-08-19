'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatPrice } from '@/lib/format'
import { useAuth } from '@/hooks/useAuth'
import { useCart } from '@/context/CartContext'
import { ApiError } from '@/services/api'
import type { ProductDetail, ProductVariant } from '@/types'

export function ProductBuyBox({ product, variants }: { product: ProductDetail; variants: ProductVariant[] }) {
  const router = useRouter()
  const { isAuthed } = useAuth()
  const { addItem } = useCart()
  const [variantId, setVariantId] = useState(variants[0]?.id)
  const [quantity, setQuantity] = useState(1)
  const [status, setStatus] = useState<'idle' | 'adding' | 'added' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  const activeVariant = variants.find((v) => v.id === variantId)
  const price = activeVariant?.price ?? product.price
  const mrp = activeVariant?.originalPrice ?? product.mrp ?? product.originalPrice

  async function handleAddToCart() {
    if (!isAuthed) {
      router.push('/login')
      return
    }
    setStatus('adding')
    setError(null)
    try {
      await addItem(product._id, quantity, variantId)
      setStatus('added')
    } catch (err) {
      setStatus('error')
      setError(err instanceof ApiError ? err.message : 'Could not add this item to your cart.')
    }
  }

  return (
    <div>
      <div className="flex items-baseline gap-3">
        <span className="text-2xl font-bold text-stone-900">{formatPrice(price)}</span>
        {mrp && mrp > price && <span className="text-stone-400 line-through">{formatPrice(mrp)}</span>}
      </div>

      {variants.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {variants.map((v) => (
            <button
              key={v.id}
              onClick={() => setVariantId(v.id)}
              className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                v.id === variantId
                  ? 'border-green-700 bg-green-700 text-white'
                  : 'border-stone-300 text-stone-700 hover:border-green-600'
              }`}
            >
              {v.size || v.name}
            </button>
          ))}
        </div>
      )}

      <div className="mt-5 flex items-center gap-3">
        <div className="flex items-center rounded-lg border border-stone-300">
          <button
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-3 py-2 text-lg text-stone-600"
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-medium">{quantity}</span>
          <button
            onClick={() => setQuantity((q) => q + 1)}
            className="px-3 py-2 text-lg text-stone-600"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
        <button
          onClick={handleAddToCart}
          disabled={status === 'adding'}
          className="flex-1 rounded-lg bg-green-700 py-2.5 font-medium text-white transition hover:bg-green-800 disabled:opacity-60"
        >
          {status === 'adding' ? 'Adding…' : status === 'added' ? 'Added ✓' : 'Add to cart'}
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  )
}

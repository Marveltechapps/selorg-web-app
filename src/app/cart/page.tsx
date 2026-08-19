'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useAuth } from '@/hooks/useAuth'
import { useCart } from '@/context/CartContext'
import { formatPrice } from '@/lib/format'

export default function CartPage() {
  const { isAuthed } = useAuth()
  const { cart, isLoading, error, updateItem, removeItem } = useCart()

  if (!isAuthed) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl font-semibold text-stone-900">Sign in to see your cart</h1>
        <p className="mt-2 text-sm text-stone-500">Your Selorg cart is saved to your account.</p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-lg bg-green-700 px-6 py-2.5 font-medium text-white hover:bg-green-800"
        >
          Sign in
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold text-stone-900">Your cart</h1>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {isLoading && cart.items.length === 0 && <p className="mt-6 text-sm text-stone-500">Loading…</p>}
      {!isLoading && cart.items.length === 0 && !error && (
        <p className="mt-6 text-sm text-stone-500">
          Your cart is empty.{' '}
          <Link href="/products" className="font-medium text-green-700 hover:underline">
            Start shopping
          </Link>
        </p>
      )}

      {cart.items.length > 0 && (
        <>
          <ul className="mt-6 divide-y divide-stone-200">
            {cart.items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 py-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                  {item.image && <Image src={item.image} alt={item.productName} fill sizes="64px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-stone-800">{item.productName}</p>
                  {item.variantSize && <p className="text-xs text-stone-500">{item.variantSize}</p>}
                  <p className="mt-1 text-sm font-semibold text-stone-900">{formatPrice(item.price)}</p>
                </div>
                <div className="flex items-center rounded-lg border border-stone-300">
                  <button
                    onClick={() => updateItem(item.productId, item.quantity - 1, item.variantId)}
                    disabled={item.quantity <= 1}
                    className="px-2.5 py-1.5 text-stone-600 disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm">{item.quantity}</span>
                  <button
                    onClick={() => updateItem(item.productId, item.quantity + 1, item.variantId)}
                    className="px-2.5 py-1.5 text-stone-600"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => removeItem(item.id)}
                  className="text-xs font-medium text-red-600 hover:underline"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-6 space-y-1 border-t border-stone-200 pt-4 text-sm">
            <div className="flex justify-between text-stone-600">
              <span>Item total</span>
              <span>{formatPrice(cart.itemTotal)}</span>
            </div>
            {cart.discount > 0 && (
              <div className="flex justify-between text-green-700">
                <span>Discount</span>
                <span>−{formatPrice(cart.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-stone-600">
              <span>Delivery fee</span>
              <span>{cart.deliveryFee > 0 ? formatPrice(cart.deliveryFee) : 'Free'}</span>
            </div>
            <div className="flex justify-between pt-2 text-base font-semibold text-stone-900">
              <span>Total</span>
              <span>{formatPrice(cart.total)}</span>
            </div>
          </div>

          <Link
            href="/checkout"
            className="mt-6 block rounded-lg bg-green-700 py-3 text-center font-medium text-white hover:bg-green-800"
          >
            Proceed to checkout
          </Link>
        </>
      )}
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { useCart } from '@/context/CartContext'
import { listAddresses, createAddress } from '@/services/address.service'
import { createOrder } from '@/services/order.service'
import { formatPrice } from '@/lib/format'
import { ApiError } from '@/services/api'
import type { Address } from '@/types'

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash on delivery' },
  { value: 'upi', label: 'UPI' },
  { value: 'card', label: 'Card' },
] as const

export default function CheckoutPage() {
  const router = useRouter()
  const { isAuthed } = useAuth()
  const { cart, refresh } = useCart()

  const [addresses, setAddresses] = useState<Address[]>([])
  const [addressId, setAddressId] = useState<string>('')
  const [paymentMethodType, setPaymentMethodType] = useState<(typeof PAYMENT_METHODS)[number]['value']>('cash')
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isPlacing, setIsPlacing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isAuthed) return
    listAddresses()
      .then((list) => {
        setAddresses(list)
        const preferred = list.find((a) => a.isDefault) || list[0]
        if (preferred) setAddressId(preferred._id)
        setShowAddressForm(list.length === 0)
      })
      .catch(() => setError('Could not load your saved addresses.'))
      .finally(() => setIsLoading(false))
  }, [isAuthed])

  async function handleAddAddress(formData: FormData) {
    setError(null)
    try {
      const address = await createAddress({
        line1: String(formData.get('line1') || ''),
        line2: String(formData.get('line2') || ''),
        city: String(formData.get('city') || ''),
        pincode: String(formData.get('pincode') || ''),
        fullName: String(formData.get('fullName') || ''),
        phone: String(formData.get('phone') || ''),
      })
      setAddresses((prev) => [...prev, address])
      setAddressId(address._id)
      setShowAddressForm(false)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save this address.')
    }
  }

  async function handlePlaceOrder() {
    if (!addressId) {
      setError('Please add a delivery address first.')
      return
    }
    setIsPlacing(true)
    setError(null)
    try {
      const order = await createOrder({
        items: cart.items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId || undefined,
          quantity: item.quantity,
        })),
        addressId,
        paymentMethodType,
      })
      await refresh()
      router.push(`/orders?placed=${order.orderNumber}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not place your order. Please try again.')
    } finally {
      setIsPlacing(false)
    }
  }

  if (!isAuthed) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl font-semibold text-stone-900">Sign in to checkout</h1>
        <Link href="/login" className="mt-6 inline-block rounded-lg bg-green-700 px-6 py-2.5 font-medium text-white hover:bg-green-800">
          Sign in
        </Link>
      </div>
    )
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl font-semibold text-stone-900">Your cart is empty</h1>
        <Link href="/products" className="mt-6 inline-block rounded-lg bg-green-700 px-6 py-2.5 font-medium text-white hover:bg-green-800">
          Start shopping
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold text-stone-900">Checkout</h1>

      <section className="mt-6">
        <h2 className="font-semibold text-stone-900">Delivery address</h2>
        {isLoading && <p className="mt-2 text-sm text-stone-500">Loading addresses…</p>}

        <div className="mt-3 space-y-2">
          {addresses.map((address) => (
            <label
              key={address._id}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition ${
                addressId === address._id ? 'border-green-700 bg-green-50' : 'border-stone-300'
              }`}
            >
              <input
                type="radio"
                name="address"
                checked={addressId === address._id}
                onChange={() => setAddressId(address._id)}
                className="mt-1"
              />
              <span>
                <span className="block font-medium text-stone-800">{address.fullName || 'Delivery address'}</span>
                <span className="text-stone-500">
                  {[address.line1, address.line2, address.city, address.pincode].filter(Boolean).join(', ')}
                </span>
              </span>
            </label>
          ))}
        </div>

        {!showAddressForm && (
          <button
            onClick={() => setShowAddressForm(true)}
            className="mt-3 text-sm font-medium text-green-700 hover:underline"
          >
            + Add a new address
          </button>
        )}

        {showAddressForm && (
          <form action={handleAddAddress} className="mt-3 space-y-3 rounded-lg border border-stone-200 p-4">
            <input name="fullName" placeholder="Full name" required className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            <input name="phone" placeholder="Phone number" required className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            <input name="line1" placeholder="Address line 1" required className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            <input name="line2" placeholder="Address line 2 (optional)" className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            <div className="flex gap-3">
              <input name="city" placeholder="City" required className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
              <input name="pincode" placeholder="Pincode" required className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="rounded-lg bg-stone-800 px-4 py-2 text-sm font-medium text-white hover:bg-stone-900">
              Save address
            </button>
          </form>
        )}
      </section>

      <section className="mt-8">
        <h2 className="font-semibold text-stone-900">Payment method</h2>
        <div className="mt-3 space-y-2">
          {PAYMENT_METHODS.map((method) => (
            <label
              key={method.value}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition ${
                paymentMethodType === method.value ? 'border-green-700 bg-green-50' : 'border-stone-300'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethodType === method.value}
                onChange={() => setPaymentMethodType(method.value)}
              />
              {method.label}
            </label>
          ))}
        </div>
      </section>

      <section className="mt-8 space-y-1 border-t border-stone-200 pt-4 text-sm">
        <div className="flex justify-between text-stone-600">
          <span>Item total</span>
          <span>{formatPrice(cart.itemTotal)}</span>
        </div>
        <div className="flex justify-between pt-2 text-base font-semibold text-stone-900">
          <span>Total</span>
          <span>{formatPrice(cart.total)}</span>
        </div>
      </section>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <button
        onClick={handlePlaceOrder}
        disabled={isPlacing || !addressId}
        className="mt-6 w-full rounded-lg bg-green-700 py-3 font-medium text-white hover:bg-green-800 disabled:opacity-60"
      >
        {isPlacing ? 'Placing order…' : `Place order · ${formatPrice(cart.total)}`}
      </button>
    </div>
  )
}

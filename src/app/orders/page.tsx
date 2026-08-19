'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { useAuth } from '@/hooks/useAuth'
import { listOrders } from '@/services/order.service'
import { formatPrice, formatDate } from '@/lib/format'
import type { Order } from '@/types'

export default function OrdersPage() {
  return (
    <Suspense fallback={null}>
      <OrdersContent />
    </Suspense>
  )
}

function OrdersContent() {
  const { isAuthed } = useAuth()
  const searchParams = useSearchParams()
  const placedOrderNumber = searchParams.get('placed')

  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isAuthed) {
      setIsLoading(false)
      return
    }
    listOrders()
      .then((page) => setOrders(page.data))
      .catch(() => setError('Could not load your orders.'))
      .finally(() => setIsLoading(false))
  }, [isAuthed])

  if (!isAuthed) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl font-semibold text-stone-900">Sign in to see your orders</h1>
        <Link href="/login" className="mt-6 inline-block rounded-lg bg-green-700 px-6 py-2.5 font-medium text-white hover:bg-green-800">
          Sign in
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold text-stone-900">Your orders</h1>

      {placedOrderNumber && (
        <p className="mt-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">
          Order {placedOrderNumber} placed successfully.
        </p>
      )}
      {error && <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {isLoading && <p className="mt-6 text-sm text-stone-500">Loading…</p>}
      {!isLoading && orders.length === 0 && !error && (
        <p className="mt-6 text-sm text-stone-500">
          No orders yet.{' '}
          <Link href="/products" className="font-medium text-green-700 hover:underline">
            Start shopping
          </Link>
        </p>
      )}

      <ul className="mt-6 space-y-4">
        {orders.map((order) => (
          <li key={order.id} className="rounded-lg border border-stone-200 p-4">
            <div className="flex items-center justify-between">
              <span className="font-medium text-stone-900">#{order.orderNumber}</span>
              <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium capitalize text-stone-700">
                {order.status}
              </span>
            </div>
            <p className="mt-1 text-xs text-stone-500">{formatDate(order.createdAt)}</p>
            <div className="mt-3 flex -space-x-2">
              {order.items.slice(0, 4).map((item) => (
                <div key={item.id} className="relative h-10 w-10 overflow-hidden rounded-full border-2 border-white bg-stone-100">
                  {item.image && <Image src={item.image} alt={item.productName} fill sizes="40px" className="object-cover" />}
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-stone-500">{order.items.length} item{order.items.length === 1 ? '' : 's'}</span>
              <span className="font-semibold text-stone-900">{formatPrice(order.totalBill)}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

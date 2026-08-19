'use client'

import Link from 'next/link'
import { ShoppingCart, User } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useCart } from '@/context/CartContext'

export function Navbar() {
  const { isAuthed } = useAuth()
  const { itemCount } = useCart()

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3">
        <Link href="/" className="text-xl font-bold tracking-tight text-green-700">
          Selorg
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-stone-600 sm:flex">
          <Link href="/products" className="transition hover:text-green-700">
            Shop
          </Link>
          <Link href="/orders" className="transition hover:text-green-700">
            Orders
          </Link>
        </nav>

        <div className="flex items-center gap-4">
          <Link href="/cart" className="relative flex items-center gap-1.5 text-stone-700 hover:text-green-700">
            <ShoppingCart size={22} />
            {itemCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-green-700 px-1 text-xs font-semibold text-white">
                {itemCount}
              </span>
            )}
          </Link>
          <Link
            href={isAuthed ? '/account' : '/login'}
            className="flex items-center gap-1.5 text-stone-700 hover:text-green-700"
          >
            <User size={22} />
          </Link>
        </div>
      </div>
    </header>
  )
}

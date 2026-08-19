'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import * as cartService from '@/services/cart.service'
import { useAuth } from '@/hooks/useAuth'
import type { Cart } from '@/types'

const EMPTY_CART: Cart = { items: [], itemTotal: 0, discount: 0, deliveryFee: 0, handlingCharge: 0, tax: 0, total: 0 }

interface CartContextValue {
  cart: Cart
  isLoading: boolean
  error: string | null
  itemCount: number
  refresh: () => Promise<void>
  addItem: (productId: string, quantity: number, variantId?: string) => Promise<void>
  updateItem: (productId: string, quantity: number, variantId?: string) => Promise<void>
  removeItem: (itemId: string) => Promise<void>
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const { isAuthed } = useAuth()
  const [cart, setCart] = useState<Cart>(EMPTY_CART)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!isAuthed) {
      setCart(EMPTY_CART)
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      setCart(await cartService.getCart())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your cart.')
    } finally {
      setIsLoading(false)
    }
  }, [isAuthed])

  useEffect(() => {
    refresh()
  }, [refresh])

  const addItem = useCallback(async (productId: string, quantity: number, variantId?: string) => {
    setCart(await cartService.addCartItem(productId, quantity, variantId))
  }, [])

  const updateItem = useCallback(async (productId: string, quantity: number, variantId?: string) => {
    setCart(await cartService.updateCartItem(productId, quantity, variantId))
  }, [])

  const removeItem = useCallback(async (itemId: string) => {
    setCart(await cartService.removeCartItem(itemId))
  }, [])

  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <CartContext.Provider value={{ cart, isLoading, error, itemCount, refresh, addItem, updateItem, removeItem }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within a CartProvider')
  return ctx
}

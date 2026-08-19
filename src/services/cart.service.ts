import { apiFetch } from './api'
import type { Cart } from '@/types'

export function getCart(): Promise<Cart> {
  return apiFetch<{ success: true; data: Cart }>('/cart', { auth: true }).then((r) => r.data)
}

export function addCartItem(productId: string, quantity: number, variantId?: string): Promise<Cart> {
  return apiFetch<{ success: true; data: Cart }>('/cart/items', {
    method: 'POST',
    auth: true,
    body: { productId, variantId, quantity },
  }).then((r) => r.data)
}

/** Updates quantity by productId + variantId — no cart line id required. */
export function updateCartItem(productId: string, quantity: number, variantId?: string): Promise<Cart> {
  return apiFetch<{ success: true; data: Cart }>('/cart/items', {
    method: 'PUT',
    auth: true,
    body: { productId, variantId, quantity },
  }).then((r) => r.data)
}

export function removeCartItem(itemId: string): Promise<Cart> {
  return apiFetch<{ success: true; data: Cart }>(`/cart/items/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
    auth: true,
  }).then((r) => r.data)
}

export function clearCart(): Promise<void> {
  return apiFetch('/cart/clear', { method: 'DELETE', auth: true })
}

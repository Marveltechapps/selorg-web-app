import { apiFetch } from './api'
import type { Order } from '@/types'

export interface OrdersPage {
  data: Order[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export function listOrders(page = 1, limit = 20): Promise<OrdersPage> {
  const qs = new URLSearchParams({ page: String(page), limit: String(limit) })
  return apiFetch<{ success: true; data: Order[]; pagination: OrdersPage['pagination'] }>(
    `/orders?${qs.toString()}`,
    { auth: true },
  ).then((r) => ({ data: r.data, pagination: r.pagination }))
}

export function getOrder(id: string): Promise<Order> {
  return apiFetch<{ success: true; data: Order }>(`/orders/${encodeURIComponent(id)}`, {
    auth: true,
  }).then((r) => r.data)
}

export interface CreateOrderItem {
  productId: string
  variantId?: string
  quantity: number
}

export interface CreateOrderInput {
  items: CreateOrderItem[]
  addressId: string
  paymentMethodType: 'cash' | 'card' | 'upi'
  couponCode?: string
}

export function createOrder(input: CreateOrderInput): Promise<Order> {
  return apiFetch<{ success: true; data: Order }>('/orders', {
    method: 'POST',
    auth: true,
    body: input,
  }).then((r) => r.data)
}

export function cancelOrder(id: string, reason?: string): Promise<Order> {
  return apiFetch<{ success: true; data: Order }>(`/orders/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    auth: true,
    body: { reason },
  }).then((r) => r.data)
}

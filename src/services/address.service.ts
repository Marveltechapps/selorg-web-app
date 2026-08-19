import { apiFetch } from './api'
import type { Address } from '@/types'

export function listAddresses(): Promise<Address[]> {
  return apiFetch<{ success: true; data: Address[] }>('/addresses', { auth: true }).then((r) => r.data)
}

export function getDefaultAddress(): Promise<Address | null> {
  return apiFetch<{ success: true; data: Address | null }>('/addresses/default', { auth: true }).then(
    (r) => r.data,
  )
}

export type AddressInput = Omit<Address, '_id' | 'isDefault'>

export function createAddress(input: AddressInput): Promise<Address> {
  return apiFetch<{ success: true; data: Address }>('/addresses', {
    method: 'POST',
    auth: true,
    body: input,
  }).then((r) => r.data)
}

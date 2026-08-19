import { apiFetch } from './api'
import type { AuthUser } from '@/types'

export function getProfile(): Promise<AuthUser> {
  return apiFetch<{ success: true; data: AuthUser }>('/user/profile', { auth: true }).then((r) => r.data)
}

export function updateProfile(input: Partial<Pick<AuthUser, 'name' | 'email'>>): Promise<AuthUser> {
  return apiFetch<{ success: true; data: AuthUser }>('/user/profile', {
    method: 'PUT',
    auth: true,
    body: input,
  }).then((r) => r.data)
}

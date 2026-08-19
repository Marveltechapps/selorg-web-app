'use client'

/**
 * Selorg auth is phone-OTP only (see selorg-backend-v1.2
 * src/customer-backend/controllers/authController.js) — there is no
 * separate password-based register/login endpoint. Verifying an OTP for a
 * new phone number both creates the account and signs it in.
 */
import { apiFetch } from './api'
import type { AuthUser } from '@/types'

export interface SendOtpResult {
  sessionId: string
  channel: string
  resendCooldownSeconds: number
}

export interface VerifyOtpResult {
  accessToken: string
  isNewUser: boolean
  user: AuthUser
}

export function sendOtp(phoneNumber: string): Promise<SendOtpResult> {
  return apiFetch<{ success: true } & SendOtpResult>('/auth/send-otp', {
    method: 'POST',
    body: { phoneNumber },
  })
}

export function resendOtp(sessionId: string): Promise<{ channel: string; resendCooldownSeconds: number }> {
  return apiFetch('/auth/resend-otp', { method: 'POST', body: { sessionId } })
}

export async function verifyOtp(sessionId: string, otp: string): Promise<VerifyOtpResult> {
  const res = await apiFetch<{ success: true; data: VerifyOtpResult }>('/auth/verify-otp', {
    method: 'POST',
    body: { sessionId, otp },
  })
  saveSession(res.data.accessToken, res.data.user)
  return res.data
}

export async function logout(): Promise<void> {
  const { token } = getSession()
  try {
    await apiFetch('/auth/logout', { method: 'POST', auth: !!token })
  } finally {
    clearSession()
  }
}

// ── client session storage (accessToken + user) ──────────────────────────────
const TOKEN_KEY = 'selorg_token'
const USER_KEY = 'selorg_user'
const AUTH_EVENT = 'selorg:auth'

export function onAuthChange(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(AUTH_EVENT, cb)
  return () => window.removeEventListener(AUTH_EVENT, cb)
}

function emitAuthChange() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(AUTH_EVENT))
}

export function saveSession(token: string, user: AuthUser) {
  if (typeof window === 'undefined') return
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
  emitAuthChange()
}

export function getSession(): { token: string | null; user: AuthUser | null } {
  if (typeof window === 'undefined') return { token: null, user: null }
  const token = localStorage.getItem(TOKEN_KEY)
  const rawUser = localStorage.getItem(USER_KEY)
  let user: AuthUser | null = null
  try {
    user = rawUser ? (JSON.parse(rawUser) as AuthUser) : null
  } catch {
    user = null
  }
  return { token, user }
}

export function clearSession() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  emitAuthChange()
}

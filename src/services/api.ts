import { getSession } from './auth.service'

/**
 * selorg-backend-v1.2's customer app (src/customer-backend/app.js) enables
 * `cors({ origin: true, credentials: true })`, so the browser can call it
 * directly — no Next.js proxy route is needed the way ecommerce-web-app uses one.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333/api/v1/customer'

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

interface RequestOptions {
  method?: string
  body?: unknown
  auth?: boolean
  cache?: RequestCache
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = false, cache = 'no-store' } = options
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const { token } = getSession()
    if (!token) throw new ApiError(401, 'Please sign in to continue.')
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.success === false) {
    throw new ApiError(res.status, data.message || `Request failed (${res.status})`)
  }
  return data as T
}

/**
 * Thin fetch wrapper around the selorg-service customer API. Mirrors the
 * pattern used in the sibling ecommerce-web-app project's src/services/api.ts,
 * adapted to selorg-service's response envelope:
 *   { success, message, data, error, pagination, timestamp }
 * (see selorg-service/src/utils/response.ts — ResponseFormatter).
 */
import { getToken } from "./session";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3333";

/** All customer-facing selorg-service routes are mounted under this prefix. */
const CUSTOMER_PREFIX = "/api/v1/customer";

/** Error carrying the HTTP status + server error code so callers can branch
 *  (e.g. redirect to /auth on 401) instead of just showing raw text. */
export class ApiError extends Error {
  readonly status: number;
  readonly code?: string | number;
  constructor(status: number, message: string, code?: string | number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T | null;
  error: { code: string | number; message: string; details?: unknown } | null;
}

interface RequestOptions {
  /** Skip attaching the Bearer token even if one is stored (public endpoints). */
  skipAuth?: boolean;
  /** AbortSignal passthrough for cancellable requests. */
  signal?: AbortSignal;
  /** Extra headers merged over the defaults. */
  headers?: Record<string, string>;
}

async function request<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  { skipAuth, signal, headers }: RequestOptions = {},
): Promise<T> {
  const url = path.startsWith("http") ? path : `${API_BASE_URL}${CUSTOMER_PREFIX}${path}`;
  const token = skipAuth ? null : getToken();

  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
    cache: "no-store",
  });

  const json = (await res.json().catch(() => null)) as Envelope<T> | null;

  if (!res.ok || !json || json.success === false) {
    const message = json?.error?.message || json?.message || `Request failed (${res.status})`;
    throw new ApiError(res.status, message, json?.error?.code);
  }

  return json.data as T;
}

export const apiGet = <T>(path: string, opts?: RequestOptions) => request<T>("GET", path, undefined, opts);
export const apiPost = <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>("POST", path, body, opts);
export const apiPut = <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>("PUT", path, body, opts);
export const apiPatch = <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>("PATCH", path, body, opts);
export const apiDelete = <T>(path: string, opts?: RequestOptions) => request<T>("DELETE", path, undefined, opts);

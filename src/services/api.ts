/**
 * Thin fetch wrapper around the selorg-service customer API. Mirrors the
 * pattern used in the sibling ecommerce-web-app project's src/services/api.ts,
 * adapted to selorg-service's response envelope:
 *   { success, message, data, error, pagination, timestamp }
 * (see selorg-service/src/utils/response.ts — ResponseFormatter).
 */
import { assertProductionApiBase } from "@/lib/apiBase";
import { clearSession, getRefreshToken, getSessionUser, getToken, saveSession } from "./session";

let handlingUnauthorized = false;
let unauthorizedResetTimer: number | null = null;

function handleUnauthorized() {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  if (path.startsWith("/auth")) return;
  // Always drop the stale token. The latch only covers the redirect, and it
  // resets so a blocked navigation cannot swallow every later 401.
  clearSession();
  if (handlingUnauthorized) return;
  handlingUnauthorized = true;
  if (unauthorizedResetTimer) window.clearTimeout(unauthorizedResetTimer);
  unauthorizedResetTimer = window.setTimeout(() => {
    handlingUnauthorized = false;
    unauthorizedResetTimer = null;
  }, 4000);
  const redirect = encodeURIComponent(path + window.location.search);
  // Centralized auth expiry — must hard-navigate to clear client state fully.
  // Param name matches useRequireAuth / AuthClient (`redirect`), not a second convention.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- not a Next.js route transition
  window.location.href = `/auth?redirect=${redirect}`;
}

const DEFAULT_BACKEND_PORT = process.env.NEXT_PUBLIC_API_PORT || "3333";

/**
 * Resolves the selorg-service origin (no path suffix).
 * - Production/staging: uses NEXT_PUBLIC_API_BASE_URL when set to a non-localhost host.
 * - LAN dev: when the page is opened via a LAN IP/hostname, targets the same host on
 *   the backend port so mobile testing works without hardcoding an IP in env.
 * - Local / SSR: uses 127.0.0.1 (not localhost) so Windows Node fetch doesn't hit
 *   IPv6 ::1 while selorg-service is listening on IPv4 0.0.0.0 only.
 */
export function resolveApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/$/, "");
  assertProductionApiBase(configured);
  const localFallback = `http://127.0.0.1:${DEFAULT_BACKEND_PORT}`;
  if (typeof window === "undefined") {
    if (!configured) return localFallback;
    // Rewrite bare localhost → 127.0.0.1 for the same IPv4 SSR reliability.
    return configured.replace(
      /^https?:\/\/localhost(?=:\d+|$)/i,
      (m) => m.replace(/localhost/i, "127.0.0.1"),
    );
  }
  if (
    configured &&
    !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured)
  ) {
    return configured;
  }
  const { hostname, protocol } = window.location;
  // LAN convenience for `next dev` only. Production must use the configured origin.
  if (hostname !== "localhost" && hostname !== "127.0.0.1") {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "NEXT_PUBLIC_API_BASE_URL must be set to a non-loopback origin for production builds.",
      );
    }
    return `${protocol}//${hostname}:${DEFAULT_BACKEND_PORT}`;
  }
  return configured?.replace(
    /^https?:\/\/localhost(?=:\d+|$)/i,
    (m) => m.replace(/localhost/i, "127.0.0.1"),
  ) || localFallback;
}

/** All customer-facing selorg-service routes are mounted under this prefix. */
const CUSTOMER_PREFIX = "/api/v1/customer";

/** Error carrying the HTTP status + server error code so callers can branch
 *  (e.g. redirect to /auth on 401) instead of just showing raw text. */
export class ApiError extends Error {
  readonly status: number;
  readonly code?: string | number;
  /** Machine-readable backend code (e.g. USER_NOT_FOUND) from error.appCode. */
  readonly appCode?: string;
  constructor(
    status: number,
    message: string,
    code?: string | number,
    appCode?: string,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.appCode = appCode;
  }
}

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T | null;
  error: {
    code: string | number;
    appCode?: string;
    message: string;
    details?: unknown;
  } | null;
}

/** Ordinary reads. Order create and payment status get a longer budget. */
const DEFAULT_TIMEOUT_MS = 20_000;
const LONG_TIMEOUT_MS = 45_000;

export function requestTimeoutMs(method: string, path: string): number {
  if (/\/payments\/worldline\/(session|complete|status)/.test(path)) return LONG_TIMEOUT_MS;
  if (method === "POST" && /\/orders\/?$/.test(path)) return LONG_TIMEOUT_MS;
  return DEFAULT_TIMEOUT_MS;
}

interface RequestOptions {
  /** Skip attaching the Bearer token even if one is stored (public endpoints). */
  skipAuth?: boolean;
  /** Do not rotate the session on 401 (the refresh call itself, OTP, logout). */
  skipRefresh?: boolean;
  /** AbortSignal passthrough for cancellable requests. */
  signal?: AbortSignal;
  /** Override the default timeout. */
  timeoutMs?: number;
  /** Extra headers merged over the defaults. */
  headers?: Record<string, string>;
}

const NO_REFRESH_PATHS = ["/auth/send-otp", "/auth/verify-otp", "/auth/resend-otp", "/auth/refresh", "/auth/logout"];

export type RefreshOutcome = "ok" | "rejected" | "unavailable";

let refreshInFlight: Promise<RefreshOutcome> | null = null;

function refreshAppCode(json: Record<string, unknown> | null): string {
  const err = json?.error as { appCode?: string; code?: string } | undefined;
  return String(err?.appCode || err?.code || "");
}

/**
 * One refresh at a time. Network and 5xx failures keep the cookies.
 * A revoked or unknown refresh token clears the session.
 */
export function refreshCustomerSession(): Promise<RefreshOutcome> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = runCustomerRefresh().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

async function runCustomerRefresh(): Promise<RefreshOutcome> {
  const refreshToken = getRefreshToken();
  const access = getToken();
  if (!refreshToken && !access) return "rejected";
  const url = `${resolveApiBaseUrl()}${CUSTOMER_PREFIX}/auth/refresh`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(!refreshToken && access ? { Authorization: `Bearer ${access}` } : {}),
      },
      body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (res.status >= 500 || res.status === 0) return "unavailable";
    if (!res.ok || !json || json.success === false) {
      const code = refreshAppCode(json);
      if (res.status >= 500) return "unavailable";
      if (code === "ACCOUNT_BLOCKED" || code === "ACCOUNT_INACTIVE" || res.status === 401 || res.status === 403) {
        clearSession();
        return "rejected";
      }
      return "unavailable";
    }
    const data = (json.data || {}) as { accessToken?: string; refreshToken?: string };
    if (!data.accessToken || !data.refreshToken) {
      clearSession();
      return "rejected";
    }
    const user = getSessionUser() || undefined;
    saveSession(data.accessToken, user, data.refreshToken);
    return "ok";
  } catch {
    return "unavailable";
  }
}

function networkErrorMessage(): string {
  return process.env.NODE_ENV === "production"
    ? "Cannot connect to the server. Please check your connection and try again."
    : "Cannot connect to the server. Make sure selorg-service is running and reachable.";
}

interface FetchedJson {
  res: Response;
  json: Record<string, unknown> | null;
}

async function fetchJson(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body: unknown | undefined,
  opts: RequestOptions | undefined,
): Promise<FetchedJson> {
  const url = path.startsWith("http") ? path : `${resolveApiBaseUrl()}${CUSTOMER_PREFIX}${path}`;
  const token = opts?.skipAuth ? null : getToken();
  const timeoutMs = opts?.timeoutMs ?? requestTimeoutMs(method, path);
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const signal = opts?.signal ? AbortSignal.any([opts.signal, timeoutSignal]) : timeoutSignal;

  if (process.env.NODE_ENV === "development") {
    console.debug(
      `[API REQUEST]\nmethod: ${method}\nendpoint: ${path}\ntimestamp: ${new Date().toISOString()}`,
    );
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...opts?.headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
      cache: "no-store",
    });
  } catch (err) {
    if (opts?.signal?.aborted && !timeoutSignal.aborted) throw err;
    const timedOut = timeoutSignal.aborted || (err instanceof Error && err.name === "TimeoutError");
    if (timedOut) {
      throw new ApiError(
        0,
        "The server took too long to respond. Please try again.",
        "TIMEOUT",
        "TIMEOUT",
      );
    }
    throw new ApiError(0, networkErrorMessage(), "NETWORK_ERROR", "NETWORK_ERROR");
  }

  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  const skipRotate = opts?.skipAuth || opts?.skipRefresh || NO_REFRESH_PATHS.some((prefix) => path.startsWith(prefix));
  if (res.status === 401 && !skipRotate) {
    const outcome = await refreshCustomerSession();
    if (outcome === "ok") return fetchJson(method, path, body, { ...opts, skipRefresh: true });
    if (outcome === "unavailable") {
      throw new ApiError(0, networkErrorMessage(), "NETWORK_ERROR", "AUTH_REFRESH_UNAVAILABLE");
    }
    handleUnauthorized();
    throw new ApiError(401, "Session expired. Please sign in again.", "UNAUTHORIZED", "UNAUTHORIZED");
  }
  return { res, json };
}

function throwEnvelopeError(res: Response, json: Record<string, unknown> | null): never {
  const err = json?.error as { message?: string; code?: string | number; appCode?: string } | undefined;
  const message = err?.message || String(json?.message || `Request failed (${res.status})`);
  const appCode = typeof err?.appCode === "string" ? err.appCode : undefined;
  throw new ApiError(res.status, message, err?.code, appCode);
}

async function request<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  opts?: RequestOptions,
): Promise<T> {
  const { res, json } = await fetchJson(method, path, body, opts);
  const envelope = json as Envelope<T> | null;
  if (!res.ok || !envelope || envelope.success === false) {
    throwEnvelopeError(res, json);
  }
  return envelope.data as T;
}

/** For endpoints that return fields outside the standard `data` envelope. */
export async function apiGetBody<T>(path: string, opts?: RequestOptions): Promise<T> {
  const { res, json } = await fetchJson("GET", path, undefined, opts);
  if (!res.ok || !json || json.success === false) throwEnvelopeError(res, json);
  return json as T;
}

/** For POST endpoints that return fields outside the standard `data` envelope. */
export async function apiPostBody<T>(path: string, body?: unknown, opts?: RequestOptions): Promise<T> {
  const { res, json } = await fetchJson("POST", path, body, opts);
  if (!res.ok || !json || json.success === false) throwEnvelopeError(res, json);
  return json as T;
}

export const apiGet = <T>(path: string, opts?: RequestOptions) => request<T>("GET", path, undefined, opts);
export const apiPost = <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>("POST", path, body, opts);
export const apiPut = <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>("PUT", path, body, opts);
export const apiPatch = <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>("PATCH", path, body, opts);
export const apiDelete = <T>(path: string, opts?: RequestOptions) => request<T>("DELETE", path, undefined, opts);

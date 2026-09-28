import { request, type APIRequestContext } from "@playwright/test";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  ADMIN_ROLE,
  API_BASE,
  TEST_OTP,
  TEST_PHONE_E164,
  adminApi,
  customerApi,
} from "./crossEnv";

export type Envelope<T = unknown> = {
  success: boolean;
  message?: string;
  data?: T;
  error?: { code?: string | number; appCode?: string; message?: string; details?: unknown } | null;
  pagination?: unknown;
  timestamp?: string;
};

export type CrossApiResult<T = unknown> = {
  status: number;
  ok: boolean;
  json: Envelope<T> | null;
  url: string;
  method: string;
  durationMs: number;
  requestBody?: unknown;
  networkError?: string;
};

let sharedCtx: APIRequestContext | null = null;

export async function ctx(): Promise<APIRequestContext> {
  if (!sharedCtx) {
    sharedCtx = await request.newContext({
      baseURL: API_BASE,
      extraHTTPHeaders: { Accept: "application/json" },
      timeout: 45_000,
    });
  }
  return sharedCtx;
}

/** Raw cross-system API call with full evidence capture. `path` may be absolute URL. */
export async function call<T = unknown>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  opts?: { body?: unknown; token?: string | null; headers?: Record<string, string> },
): Promise<CrossApiResult<T>> {
  const c = await ctx();
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(opts?.body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(opts?.token ? { Authorization: `Bearer ${opts.token}` } : {}),
    ...opts?.headers,
  };
  const started = Date.now();
  try {
    const res = await c.fetch(url, { method, headers, data: opts?.body });
    const text = await res.text();
    let json: Envelope<T> | null = null;
    try {
      json = text ? (JSON.parse(text) as Envelope<T>) : null;
    } catch {
      json = null;
    }
    return {
      status: res.status(),
      ok: res.ok(),
      json,
      url,
      method,
      durationMs: Date.now() - started,
      requestBody: opts?.body,
    };
  } catch (err) {
    return {
      status: 0,
      ok: false,
      json: null,
      url,
      method,
      durationMs: Date.now() - started,
      requestBody: opts?.body,
      networkError: err instanceof Error ? err.message : String(err),
    };
  }
}

export const customerCall = <T = unknown>(
  method: CrossApiResult["method"],
  path: string,
  opts?: { body?: unknown; token?: string | null },
) => call<T>(method as never, customerApi(path), opts);

export const adminCall = <T = unknown>(
  method: CrossApiResult["method"],
  path: string,
  opts?: { body?: unknown; token?: string | null },
) => call<T>(method as never, adminApi(path), opts);

// ─── Sessions ────────────────────────────────────────────────────────────────

export type AdminSession = { token: string; userId: string; email: string; role: string };
export type CustomerSession = {
  token: string;
  userId: string;
  user: { _id: string; name?: string; phoneNumber?: string | null; email?: string | null };
};

/** Real admin login against /api/v1/admin/auth/login (same payload as dashboard SPA). */
export async function loginAdminApi(): Promise<AdminSession> {
  const res = await call<{ token: string; user: { _id?: string; id?: string; email: string; role: string } }>(
    "POST",
    adminApi("/auth/login"),
    { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: ADMIN_ROLE } },
  );
  if (res.networkError) throw new Error(`BLOCKED: admin login network error ${res.networkError}`);
  if (res.status !== 200 || !res.json?.success || !res.json.data?.token) {
    throw new Error(`Admin login failed status=${res.status} body=${JSON.stringify(res.json)}`);
  }
  const u = res.json.data.user;
  return {
    token: res.json.data.token,
    userId: String(u._id ?? u.id ?? ""),
    email: u.email,
    role: u.role,
  };
}

/** Real customer OTP login (fixed test OTP, non-prod backend allowance). */
export async function loginCustomerApi(): Promise<CustomerSession> {
  let send = await customerCall<{ sessionId: string }>("POST", "/auth/send-otp", {
    body: { phoneNumber: TEST_PHONE_E164, preferredChannel: "sms", intent: "login" },
  });
  if (send.status === 404 && send.json?.error?.appCode === "USER_NOT_FOUND") {
    send = await customerCall<{ sessionId: string }>("POST", "/auth/send-otp", {
      body: { phoneNumber: TEST_PHONE_E164, preferredChannel: "sms", intent: "signup" },
    });
  }
  if (send.status !== 200 || !send.json?.data?.sessionId) {
    throw new Error(`send-otp failed status=${send.status} body=${JSON.stringify(send.json)}`);
  }
  const verify = await customerCall<{
    accessToken: string;
    user: { _id: string; name?: string; phoneNumber?: string | null; email?: string | null };
  }>("POST", "/auth/verify-otp", { body: { sessionId: send.json.data.sessionId, otp: TEST_OTP } });
  if (verify.status !== 200 || !verify.json?.data?.accessToken) {
    throw new Error(`verify-otp failed status=${verify.status} body=${JSON.stringify(verify.json)}`);
  }
  return {
    token: verify.json.data.accessToken,
    userId: verify.json.data.user._id,
    user: verify.json.data.user,
  };
}

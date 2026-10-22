/**
 * Customer session on the web app.
 *
 * The API issues one customer access JWT (no customer refresh-token store).
 * That JWT is sent as `Authorization: Bearer` and as the Socket.IO auth token,
 * so the page has to be able to read it. The API host is a different origin
 * from this site, so an HttpOnly cookie set by the API would be a third-party
 * cookie and is not a reliable session. `document.cookie` also cannot set
 * HttpOnly. The token therefore lives in a first-party cookie (Path=/,
 * SameSite=Lax, Secure on https) and is not written to localStorage.
 *
 * Max-Age is 7 days, matching auth.service ACCESS_EXPIRES_SECONDS. There is no refresh token, so
 * any XSS can read a token that stays valid for that whole window. Logout
 * calls /auth/logout best-effort; unless the API denylists the JWT, a stolen
 * token remains valid after the cookie is cleared. Content-Security-Policy
 * on the production response is the mitigation for that storage choice.
 * A normal browser keeps the cookie across refresh and restart until it
 * expires. A private window uses its own cookie jar and drops every cookie
 * in it — including Max-Age cookies — when the private session ends.
 * Nothing here detects private mode.
 */
export interface SessionUser {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  phoneVerified: boolean;
}

const TOKEN_KEY = "selorg_token";
const USER_KEY = "selorg_user";

/** Absolute session length. Matches the customer access JWT default. */
export const CUSTOMER_SESSION_MAX_AGE_SEC = 7 * 24 * 60 * 60;

const AUTH_EVENT = "selorg:auth";

export function onAuthChange(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(AUTH_EVENT, cb);
  return () => window.removeEventListener(AUTH_EVENT, cb);
}

function emitAuthChange() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AUTH_EVENT));
}

/** Cookie attribute string. Max-Age makes it persistent; omit it only for a browser-session cookie. */
export function formatAuthCookie(
  name: string,
  value: string,
  maxAgeSec: number,
  secure: boolean,
): string {
  const secureAttr = secure ? "; Secure" : "";
  return `${name}=${encodeURIComponent(value)}; Max-Age=${maxAgeSec}; Path=/; SameSite=Lax${secureAttr}`;
}

function setCookie(name: string, value: string, maxAgeSec: number) {
  if (typeof document === "undefined") return;
  const secure = typeof location !== "undefined" && location.protocol === "https:";
  document.cookie = formatAuthCookie(name, value, maxAgeSec, secure);
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp("(?:^|; )" + escaped + "=([^;]*)"));
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

function delCookie(name: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
}

function readLegacyStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function removeLegacyStorage(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore quota/availability errors */
  }
}

export function saveSession(token: string, user?: SessionUser) {
  if (typeof window === "undefined") return;
  setCookie(TOKEN_KEY, token, CUSTOMER_SESSION_MAX_AGE_SEC);
  if (user) setCookie(USER_KEY, JSON.stringify(user), CUSTOMER_SESSION_MAX_AGE_SEC);
  removeLegacyStorage(TOKEN_KEY);
  removeLegacyStorage(USER_KEY);
  emitAuthChange();
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  let token = getCookie(TOKEN_KEY);
  if (!token) {
    const legacy = readLegacyStorage(TOKEN_KEY);
    if (legacy) {
      removeLegacyStorage(TOKEN_KEY);
      if (!isJwtExpired(legacy)) {
        setCookie(TOKEN_KEY, legacy, CUSTOMER_SESSION_MAX_AGE_SEC);
        token = legacy;
      }
    }
  }
  if (token && isJwtExpired(token)) {
    clearSession();
    return null;
  }
  return token;
}

/** Decode JWT `exp` without verifying the signature — used only to drop
 *  obviously-expired tokens before they trigger a 401 round-trip. */
export function isJwtExpired(token: string, nowMs: number = Date.now()): boolean {
  try {
    const parts = token.split(".");
    if (parts.length < 2 || !parts[1]) return false;
    const json = atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(json) as { exp?: number };
    if (typeof payload.exp !== "number") return false;
    return payload.exp * 1000 <= nowMs + 30_000;
  } catch {
    return false;
  }
}

export function getSessionUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  const tryParse = (raw: string | null): SessionUser | null => {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as SessionUser;
    } catch {
      return null;
    }
  };
  const fromCookie = tryParse(getCookie(USER_KEY));
  if (fromCookie) return fromCookie;
  const legacy = readLegacyStorage(USER_KEY);
  if (!legacy) return null;
  const parsed = tryParse(legacy);
  removeLegacyStorage(USER_KEY);
  if (parsed) setCookie(USER_KEY, JSON.stringify(parsed), CUSTOMER_SESSION_MAX_AGE_SEC);
  return parsed;
}

export function clearSession() {
  if (typeof window === "undefined") return;
  delCookie(TOKEN_KEY);
  delCookie(USER_KEY);
  removeLegacyStorage(TOKEN_KEY);
  removeLegacyStorage(USER_KEY);
  emitAuthChange();
}

/**
 * Customer session on the web app.
 *
 * The API issues a customer access JWT plus an opaque refresh token. The
 * access JWT is sent as `Authorization: Bearer` and as the Socket.IO auth
 * token, so the page has to be able to read it. The API host is a different
 * origin from this site, so an HttpOnly cookie set by the API would be a
 * third-party cookie and is not a reliable session. `document.cookie` also
 * cannot set HttpOnly. Both values therefore live in first-party cookies
 * (Path=/, SameSite=Lax, Secure on https) and are not written to localStorage.
 *
 * The access cookie Max-Age matches the access JWT (7 days). The refresh
 * cookie lasts 30 days, matching CUSTOMER_REFRESH_EXPIRE_DAYS. An expired
 * access cookie is not a logout when the refresh cookie is still present —
 * the API client rotates it. Logout calls /auth/logout with the refresh
 * token. Content-Security-Policy on the production response is the mitigation
 * for this storage choice: a script that can read the cookie can read the
 * refresh token too.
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
const REFRESH_KEY = "selorg_refresh";
const USER_KEY = "selorg_user";

/** Absolute access-token cookie length. Matches the customer access JWT default. */
export const CUSTOMER_SESSION_MAX_AGE_SEC = 7 * 24 * 60 * 60;
/** Refresh-session cookie length. Matches the server refresh-token window. */
export const CUSTOMER_REFRESH_MAX_AGE_SEC = 30 * 24 * 60 * 60;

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

export function saveSession(token: string, user?: SessionUser, refreshToken?: string | null) {
  if (typeof window === "undefined") return;
  setCookie(TOKEN_KEY, token, CUSTOMER_SESSION_MAX_AGE_SEC);
  if (user) setCookie(USER_KEY, JSON.stringify(user), CUSTOMER_REFRESH_MAX_AGE_SEC);
  if (refreshToken) setCookie(REFRESH_KEY, refreshToken, CUSTOMER_REFRESH_MAX_AGE_SEC);
  removeLegacyStorage(TOKEN_KEY);
  removeLegacyStorage(USER_KEY);
  emitAuthChange();
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return getCookie(REFRESH_KEY);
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
    delCookie(TOKEN_KEY);
    // A refresh cookie can still mint a new access token. Dropping it here
    // was logging the customer out on the day the access JWT expired.
    if (!getCookie(REFRESH_KEY)) clearSession();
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
  delCookie(REFRESH_KEY);
  delCookie(USER_KEY);
  removeLegacyStorage(TOKEN_KEY);
  removeLegacyStorage(USER_KEY);
  emitAuthChange();
}

"use client";

/**
 * Client-side session storage: the selorg-service access token + cached user.
 * Persisted in cookies (readable by server components later if needed) with
 * localStorage as a fallback, matching ecommerce-web-app's auth.service.ts
 * pattern. Fires a same-tab event so contexts (cart, wallet, etc.) can react
 * to login/logout without a page reload.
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
const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 days — matches typical JWT expiry window

const AUTH_EVENT = "selorg:auth";

export function onAuthChange(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(AUTH_EVENT, cb);
  return () => window.removeEventListener(AUTH_EVENT, cb);
}

function emitAuthChange() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AUTH_EVENT));
}

function setCookie(name: string, value: string, maxAgeSec: number) {
  if (typeof document === "undefined") return;
  const secure = typeof location !== "undefined" && location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAgeSec}; Path=/; SameSite=Lax${secure}`;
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

export function saveSession(token: string, user?: SessionUser) {
  if (typeof window === "undefined") return;
  setCookie(TOKEN_KEY, token, SESSION_MAX_AGE);
  if (user) setCookie(USER_KEY, JSON.stringify(user), SESSION_MAX_AGE);
  try {
    localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* ignore quota/availability errors */
  }
  emitAuthChange();
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  let token = getCookie(TOKEN_KEY);
  if (!token) {
    try {
      token = localStorage.getItem(TOKEN_KEY);
      if (token) setCookie(TOKEN_KEY, token, SESSION_MAX_AGE);
    } catch {
      /* ignore */
    }
  }
  return token;
}

export function getSessionUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  let raw = getCookie(USER_KEY);
  if (!raw) {
    try {
      raw = localStorage.getItem(USER_KEY);
    } catch {
      raw = null;
    }
  }
  try {
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  if (typeof window === "undefined") return;
  delCookie(TOKEN_KEY);
  delCookie(USER_KEY);
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
  emitAuthChange();
}

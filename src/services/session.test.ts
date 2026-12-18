/**
 * @vitest-environment jsdom
 *
 * Cookie-jar checks below model browser rules. They do not detect private mode.
 * A normal profile keeps Max-Age cookies across restart. A private window has
 * its own jar and drops it, Max-Age included, when that private session closes.
 */
import { afterEach, describe, expect, it } from "vitest";
import {
  CUSTOMER_SESSION_MAX_AGE_SEC,
  clearSession,
  formatAuthCookie,
  getToken,
  isJwtExpired,
  saveSession,
} from "./session";

const USER = {
  id: "user-1",
  name: "Asha",
  email: null,
  phone: "9876543210",
  phoneVerified: true,
};

function jwtWithExp(expSeconds: number): string {
  const payload = btoa(JSON.stringify({ exp: expSeconds }))
    .replace(/=+$/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return `eyJhbGciOiJub25lIn0.${payload}.sig`;
}

/** In-memory stand-in for one browser profile's cookie jar. */
class CookieJar {
  private cookies = new Map<string, { value: string; maxAge: number | null }>();

  write(serialized: string) {
    const parts = serialized.split(";").map((part) => part.trim());
    const pair = parts[0];
    if (!pair) return;
    const attrs = parts.slice(1);
    const eq = pair.indexOf("=");
    const name = pair.slice(0, eq);
    const value = decodeURIComponent(pair.slice(eq + 1));
    const maxAgeAttr = attrs.find((attr) => /^max-age=/i.test(attr));
    const maxAge = maxAgeAttr ? Number(maxAgeAttr.split("=")[1]) : null;
    if (maxAge === 0) {
      this.cookies.delete(name);
      return;
    }
    this.cookies.set(name, { value, maxAge });
  }

  has(name: string): boolean {
    return this.cookies.has(name);
  }

  /** Closing a private session destroys the whole jar, persistent cookies included. */
  closePrivateSession() {
    this.cookies.clear();
  }
}

describe("customer web session", () => {
  afterEach(() => {
    clearSession();
    localStorage.clear();
  });

  it("stays authenticated after a later read, the way a page refresh does", () => {
    const token = jwtWithExp(Math.floor(Date.now() / 1000) + CUSTOMER_SESSION_MAX_AGE_SEC);
    saveSession(token, USER);
    expect(getToken()).toBe(token);
  });

  it("uses a 7-day Max-Age cookie so a normal browser keeps the session across restart", () => {
    const token = jwtWithExp(Math.floor(Date.now() / 1000) + CUSTOMER_SESSION_MAX_AGE_SEC);
    const writes: string[] = [];
    const cookie = Object.getOwnPropertyDescriptor(Document.prototype, "cookie");
    Object.defineProperty(document, "cookie", {
      configurable: true,
      get: () => cookie?.get?.call(document) ?? "",
      set: (value: string) => {
        writes.push(value);
        cookie?.set?.call(document, value);
      },
    });

    saveSession(token, USER);

    const tokenWrite = writes.find((line) => line.startsWith("selorg_token="));
    expect(tokenWrite).toContain(`Max-Age=${CUSTOMER_SESSION_MAX_AGE_SEC}`);
    expect(tokenWrite).toContain("Path=/");
    expect(tokenWrite).toContain("SameSite=Lax");
    expect(tokenWrite).not.toMatch(/HttpOnly/i);
    expect(CUSTOMER_SESSION_MAX_AGE_SEC).toBe(7 * 24 * 60 * 60);

    if (cookie) Object.defineProperty(document, "cookie", cookie);
  });

  it("keeps the refresh cookie when the access token has expired", () => {
    const expired = jwtWithExp(Math.floor(Date.now() / 1000) - 60);
    saveSession(expired, USER, "refresh-token-value");
    expect(getToken()).toBeNull();
    expect(document.cookie).not.toContain("selorg_token=");
    expect(document.cookie).toContain("selorg_refresh=");
  });

  it("drops the session once the 7-day token has expired", () => {
    const expired = jwtWithExp(Math.floor(Date.now() / 1000) - 60);
    saveSession(expired, USER);
    expect(isJwtExpired(expired)).toBe(true);
    expect(getToken()).toBeNull();
    expect(document.cookie).not.toContain("selorg_token=");
  });

  it("keeps a private-window login only until that private cookie jar is closed", () => {
    const token = jwtWithExp(Math.floor(Date.now() / 1000) + CUSTOMER_SESSION_MAX_AGE_SEC);
    const serialized = formatAuthCookie("selorg_token", token, CUSTOMER_SESSION_MAX_AGE_SEC, true);
    const privateJar = new CookieJar();
    privateJar.write(serialized);
    expect(privateJar.has("selorg_token")).toBe(true);

    privateJar.closePrivateSession();
    expect(privateJar.has("selorg_token")).toBe(false);

    const nextPrivateWindow = new CookieJar();
    expect(nextPrivateWindow.has("selorg_token")).toBe(false);
  });

  it("does not copy the token into localStorage", () => {
    const token = jwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    localStorage.setItem("selorg_token", "stale");
    saveSession(token, USER);
    expect(localStorage.getItem("selorg_token")).toBeNull();
    expect(localStorage.getItem("selorg_user")).toBeNull();
    expect(getToken()).toBe(token);
  });

  it("moves a legacy localStorage token into the cookie and deletes the storage copy", () => {
    const token = jwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    localStorage.setItem("selorg_token", token);
    expect(getToken()).toBe(token);
    expect(localStorage.getItem("selorg_token")).toBeNull();
    expect(getToken()).toBe(token);
  });

  it("clears the cookie on logout so the next read is signed out", () => {
    const token = jwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    saveSession(token, USER);
    clearSession();
    expect(getToken()).toBeNull();
    expect(document.cookie).not.toContain("selorg_token=");
    expect(document.cookie).not.toContain("selorg_refresh=");
    expect(localStorage.getItem("selorg_token")).toBeNull();
  });
});

import path from "node:path";
import fs from "node:fs";

// CJS transpile (Playwright) — __dirname is available at runtime.

/** Absolute path to the backend service (for .env + mongoose resolution). */
export const BACKEND_DIR = path.resolve(__dirname, "..", "..", "..", "..", "selorg-service Ai");

/** Absolute path to the customer web app (for socket.io-client resolution). */
export const WEBAPP_DIR = path.resolve(__dirname, "..", "..");

function readBackendEnv(key: string): string {
  try {
    const raw = fs.readFileSync(path.join(BACKEND_DIR, ".env"), "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(new RegExp(`^${key}=(.*)$`));
      const value = m?.[1];
      if (value != null) return value.trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    /* fall through */
  }
  return "";
}

export const API_BASE = (process.env.API_BASE_URL || "http://127.0.0.1:3333").replace(/\/$/, "");
export const WEB_BASE = (process.env.WEB_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
export const ADMIN_WEB_BASE = (process.env.ADMIN_WEB_BASE_URL || "http://localhost:5174").replace(/\/$/, "");

export const CUSTOMER_PREFIX = "/api/v1/customer";
export const ADMIN_PREFIX = "/api/v1/admin";

/** Seeded super-admin (same defaults as admin-dashboard e2e/helpers/env.ts). */
export const ADMIN_EMAIL = process.env.ADMIN_TEST_EMAIL || "hemanathc0112@gmail.com";
export const ADMIN_PASSWORD = process.env.ADMIN_TEST_PASSWORD || "Selorg@2024";
export const ADMIN_ROLE = process.env.ADMIN_TEST_ROLE || "admin";
export const ADMIN_UI_ROLE = process.env.ADMIN_TEST_UI_ROLE || "Super Admin";

/** Fixed test customer (backend non-prod fixed-OTP allowance). */
export const TEST_MOBILE = (process.env.OTP_TEST_MOBILE || "9698790921").replace(/\D/g, "").slice(-10);
export const TEST_OTP = process.env.OTP_TEST_OTP || "8790";
export const TEST_PHONE_E164 = `+91${TEST_MOBILE}`;

/** Mongo connection string read straight from the backend .env (never hardcoded). */
export const MONGO_URI = process.env.MONGO_URI || readBackendEnv("MONGO_URI");

export function customerApi(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${CUSTOMER_PREFIX}${p}`;
}

export function adminApi(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${ADMIN_PREFIX}${p}`;
}

// Builds the child-process env for a partner brand run (see with-brand.mjs).
//
// Selorg is unchanged: Next loads the root .env files as usual. For a partner, values come from
// env/<brand>/.env and env/<brand>/.env.<mode>. Next never overrides a variable that is already
// defined (even as ""), so every Selorg root key the partner does not set is pinned to "" unless
// it is listed as brand-neutral — that is what stops Selorg's URL or Maps key leaking into a
// partner build. Errors name keys only, never values.
import fs from "node:fs";
import path from "node:path";

export const SPEC = {
  shareable: ["NEXT_ALLOWED_DEV_ORIGINS", "NEXT_PUBLIC_API_PORT"],
  requiredInProduction: ["NEXT_PUBLIC_API_BASE_URL"],
  brandSpecific: ["NEXT_PUBLIC_API_BASE_URL", "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY", "BRAND_MEDIA_HOSTS"],
  hostKeys: ["NEXT_PUBLIC_API_BASE_URL"],
};

const SELORG_HOST = /(^|\.)selorg\.(com|in)$/i;
const LOOPBACK = /^(localhost|127\.|10\.|192\.168\.|0\.0\.0\.0|\[::1\])/i;

export function parseEnv(text) {
  const out = {};
  for (const line of String(text).split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!m) continue;
    let v = m[2].trim();
    if (/^(['"]).*\1$/.test(v)) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, "");
    out[m[1]] = v;
  }
  return out;
}

const readEnv = (file) => (fs.existsSync(file) ? parseEnv(fs.readFileSync(file, "utf8")) : null);

/** Mode Next will run in for this command. */
export function modeFor(command, args = []) {
  const words = [command, ...args].join(" ");
  return /\bnext\s+dev\b/.test(words) ? "development" : "production";
}

/** Files Next itself would load for Selorg in this mode. */
function selorgFiles(root, mode) {
  return [".env", ".env.local", `.env.${mode}`, `.env.${mode}.local`].map((f) => path.join(root, f));
}

function hostname(value) {
  try {
    return new URL(value).hostname;
  } catch {
    return "";
  }
}

/**
 * @returns {{ env: Record<string,string>, errors: string[], inherited: string[], pinned: string[] }}
 */
export function partnerChildEnv({ brand, mode, root, baseEnv = {} }) {
  const errors = [];
  const partnerFiles = [path.join(root, "env", brand, ".env"), path.join(root, "env", brand, `.env.${mode}`)];
  const found = partnerFiles.map(readEnv).filter(Boolean);
  if (found.length === 0) {
    return { env: {}, errors: [`No env/${brand}/.env or env/${brand}/.env.${mode}; nothing is inherited from Selorg.`], inherited: [], pinned: [] };
  }
  const partner = {};
  for (const values of found) {
    for (const [k, v] of Object.entries(values)) if (v.trim() !== "") partner[k] = v.trim();
  }

  const selorg = {};
  for (const values of selorgFiles(root, mode).map(readEnv).filter(Boolean)) Object.assign(selorg, values);

  const env = { ...partner };
  const inherited = [];
  const pinned = [];
  for (const k of Object.keys(selorg)) {
    if (k in env) continue;
    if (SPEC.shareable.includes(k) && selorg[k].trim() !== "") {
      env[k] = selorg[k].trim();
      inherited.push(k);
    } else {
      env[k] = "";
      pinned.push(k);
    }
  }
  for (const k of [...SPEC.brandSpecific, ...SPEC.requiredInProduction]) {
    if (!(k in env) && baseEnv[k] !== undefined) {
      env[k] = "";
      pinned.push(k);
    }
  }

  if (mode === "production") {
    for (const k of SPEC.requiredInProduction) {
      if (!env[k]) errors.push(`${k} is required for ${brand} in production and is missing or empty.`);
    }
  }
  for (const k of SPEC.brandSpecific) {
    if (env[k] && selorg[k] && env[k] === selorg[k].trim()) errors.push(`${k} reuses the Selorg value; ${brand} needs its own.`);
  }
  for (const k of SPEC.hostKeys) {
    if (!env[k]) continue;
    const host = hostname(env[k]);
    if (!host) errors.push(`${k} is not a valid URL.`);
    else if (SELORG_HOST.test(host)) errors.push(`${k} points at a Selorg host.`);
    else if (mode === "production" && (!env[k].startsWith("https://") || LOOPBACK.test(host))) {
      errors.push(`${k} must be a public https URL in production.`);
    }
  }
  for (const h of (env.BRAND_MEDIA_HOSTS || "").split(",").map((s) => s.trim()).filter(Boolean)) {
    if (SELORG_HOST.test(h) || /selorg/i.test(h)) errors.push("BRAND_MEDIA_HOSTS lists a Selorg host.");
  }
  return { env, errors: [...new Set(errors)], inherited, pinned };
}

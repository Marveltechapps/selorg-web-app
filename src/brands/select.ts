/**
 * Build-time brand selection. Imported by next.config.ts, so it must not import
 * anything that needs the bundler (no "@/" or "@brand/" paths).
 */

export const BRAND_KEYS = ["selorg", "sodakku"] as const;
export type BrandKey = (typeof BRAND_KEYS)[number];

export function resolveBrandKey(raw: string | undefined): BrandKey {
  const key = (raw?.trim() || "selorg").toLowerCase();
  if (!(BRAND_KEYS as readonly string[]).includes(key)) {
    throw new Error(`Unknown BRAND "${raw}". Expected one of: ${BRAND_KEYS.join(", ")}.`);
  }
  return key as BrandKey;
}

const SELORG_HOST = /(^|\.)selorg\.com$/i;

/** Env keys that point the browser at a backend. */
const API_ENV_KEYS = ["NEXT_PUBLIC_API_BASE_URL"] as const;

/**
 * A partner brand must never talk to a Selorg backend or load Selorg media, in any mode, and a
 * production build must name its own API (there is no Selorg fallback for a partner).
 */
export function brandEnvProblems(key: BrandKey, env: Record<string, string | undefined>, production = false): string[] {
  if (key === "selorg") return [];
  const problems: string[] = [];
  const offending = API_ENV_KEYS.filter((name) => {
    const value = env[name]?.trim();
    if (!value) return false;
    try {
      return SELORG_HOST.test(new URL(value).hostname);
    } catch {
      return false;
    }
  });
  if (offending.length) {
    problems.push(`Brand "${key}" must not use a Selorg API host. Set its own value for: ${offending.join(", ")}.`);
  }
  if (production && !env.NEXT_PUBLIC_API_BASE_URL?.trim()) {
    problems.push(`Brand "${key}" production build needs NEXT_PUBLIC_API_BASE_URL in env/${key}/.env.production.`);
  }
  if ((env.BRAND_MEDIA_HOSTS ?? "").split(",").some((h) => /selorg/i.test(h))) {
    problems.push(`Brand "${key}" must not list Selorg hosts in BRAND_MEDIA_HOSTS.`);
  }
  return problems;
}

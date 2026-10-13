/**
 * Per-brand Content-Security-Policy and image hosts. Imported by next.config.ts, so it must not
 * import anything that needs the bundler (no "@/" or "@brand/" paths).
 *
 * Selorg's values are exactly the previous hardcoded ones. A partner brand never gets Selorg's
 * API, CDN or bucket: its API comes from NEXT_PUBLIC_API_BASE_URL and its media hosts from
 * BRAND_MEDIA_HOSTS (comma-separated hostnames).
 */
import type { BrandKey } from "./select";

type Env = Record<string, string | undefined>;
type RemotePattern = { protocol: "http" | "https"; hostname: string; pathname: string };

const SELORG_API_ORIGIN = "https://api.selorg.com";
const SELORG_API_WS = "wss://api.selorg.com";

export function brandMediaHosts(env: Env): string[] {
  return (env.BRAND_MEDIA_HOSTS ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""))
    .filter(Boolean);
}

function apiSources(brand: BrandKey, env: Env): string {
  const configured = env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/$/, "");
  if (configured) {
    try {
      const url = new URL(configured);
      return `${url.origin} ${url.protocol === "https:" ? "wss:" : "ws:"}//${url.host}`;
    } catch {
      /* fall through */
    }
  }
  return brand === "selorg" ? `${SELORG_API_ORIGIN} ${SELORG_API_WS}` : "";
}

export function contentSecurityPolicy(brand: BrandKey, env: Env): string {
  const media = brandMediaHosts(env).map((h) => `https://${h}`);
  const imgHosts =
    brand === "selorg"
      ? "https://cdn.selorg.com https://d28izrv1rzt34w.cloudfront.net https://images.pexels.com https://flagcdn.com https://selorg-product-images.s3.ap-south-1.amazonaws.com"
      : ["https://images.pexels.com", "https://flagcdn.com", ...media].join(" ");
  const mediaHosts =
    brand === "selorg"
      ? "https://cdn.selorg.com https://d28izrv1rzt34w.cloudfront.net https://selorg-product-images.s3.ap-south-1.amazonaws.com"
      : media.join(" ");
  const api = apiSources(brand, env);
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'self'",
    "script-src 'self' 'unsafe-inline' https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://maps.googleapis.com https://maps.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://fonts.googleapis.com",
    // flagcdn.com serves the country icons on the phone login picker. This
    // policy is production-only, so those icons load on localhost and are
    // blocked on the live host unless the CDN is listed here.
    `img-src 'self' data: blob: https://www.paynimo.com https://*.paynimo.com https://*.worldline.com ${imgHosts} https://maps.gstatic.com https://maps.googleapis.com https://*.google.com https://*.googleapis.com https://*.gstatic.com https://*.ggpht.com https://tile.openstreetmap.org https://*.tile.openstreetmap.org`,
    "font-src 'self' data: https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://fonts.gstatic.com",
    `connect-src 'self' ${api ? `${api} ` : ""}https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://maps.googleapis.com https://maps.gstatic.com`,
    "frame-src 'self' https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://www.google.com https://maps.google.com https://www.youtube-nocookie.com https://www.youtube.com",
    `media-src 'self' blob:${mediaHosts ? ` ${mediaHosts}` : ""}`,
    "worker-src 'self' blob:",
  ].join("; ");
}

export function imageRemotePatterns(brand: BrandKey, env: Env): RemotePattern[] {
  const local: RemotePattern[] = [
    { protocol: "http", hostname: "localhost", pathname: "/uploads/**" },
    { protocol: "http", hostname: "127.0.0.1", pathname: "/uploads/**" },
  ];
  const pexels: RemotePattern = { protocol: "https", hostname: "images.pexels.com", pathname: "/**" };
  if (brand !== "selorg") {
    return [pexels, ...brandMediaHosts(env).map((hostname) => ({ protocol: "https" as const, hostname, pathname: "/**" })), ...local];
  }
  return [
    pexels,
    // Storefront assets only. New buckets should go through cdn.selorg.com
    // or be added here — the image optimizer must not proxy arbitrary S3 hosts.
    { protocol: "https", hostname: "selorg-product-images.s3.ap-south-1.amazonaws.com", pathname: "/**" },
    { protocol: "https", hostname: "d28izrv1rzt34w.cloudfront.net", pathname: "/**" },
    { protocol: "https", hostname: "cdn.selorg.com", pathname: "/**" },
    ...local,
  ];
}

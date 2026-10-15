import type { NextConfig } from "next";
import { assertProductionApiBase } from "./src/lib/apiBase";

assertProductionApiBase(process.env.NEXT_PUBLIC_API_BASE_URL);

function contentSecurityPolicy(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/$/, "");
  let apiOrigin = "https://api.selorg.com";
  let apiWs = "wss://api.selorg.com";
  if (configured) {
    try {
      const url = new URL(configured);
      apiOrigin = url.origin;
      apiWs = `${url.protocol === "https:" ? "wss:" : "ws:"}//${url.host}`;
    } catch {
      /* keep the production default */
    }
  }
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
    "img-src 'self' data: blob: https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://cdn.selorg.com https://d28izrv1rzt34w.cloudfront.net https://images.pexels.com https://flagcdn.com https://selorg-product-images.s3.ap-south-1.amazonaws.com https://maps.gstatic.com https://maps.googleapis.com https://*.google.com https://*.googleapis.com https://*.gstatic.com https://*.ggpht.com https://tile.openstreetmap.org https://*.tile.openstreetmap.org",
    "font-src 'self' data: https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://fonts.gstatic.com",
    `connect-src 'self' ${apiOrigin} ${apiWs} https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://maps.googleapis.com https://maps.gstatic.com`,
    "frame-src 'self' https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://www.google.com https://maps.google.com https://www.youtube-nocookie.com https://www.youtube.com",
    "media-src 'self' blob: https://cdn.selorg.com https://d28izrv1rzt34w.cloudfront.net https://selorg-product-images.s3.ap-south-1.amazonaws.com",
    "worker-src 'self' blob:",
  ].join("; ");
}

/**
 * Normalize NEXT_ALLOWED_DEV_ORIGINS entries to hostnames Next expects
 * (e.g. "192.168.1.47" — with or without protocol/port in the env value).
 */
function toDevOriginHost(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  try {
    if (/^https?:\/\//i.test(trimmed)) return new URL(trimmed).hostname;
  } catch {
    /* fall through */
  }
  return trimmed.replace(/^https?:\/\//i, "").split("/")[0]!.split(":")[0]!;
}

const envOrigins = (process.env.NEXT_ALLOWED_DEV_ORIGINS ?? "")
  .split(",")
  .map(toDevOriginHost)
  .filter(Boolean);

// Next.js 15+ blocks cross-origin /_next/* asset loads in dev. `localhost` and
// `127.0.0.1` are different origins — Playwright and resolveApiBaseUrl use
// 127.0.0.1, so without this every dynamic chunk 403s and React never hydrates
// (Continue / auth guards / cart hydrate appear broken).
const allowedDevOrigins = Array.from(
  new Set(["127.0.0.1", "localhost", ...envOrigins]),
);

const nextConfig: NextConfig = {
  // Produces .next/standalone (minimal server.js + traced deps) for the Docker runner stage.
  output: "standalone",
  allowedDevOrigins,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.pexels.com",
        pathname: "/**",
      },
      // Storefront assets only. New buckets should go through cdn.selorg.com
      // or be added here — the image optimizer must not proxy arbitrary S3 hosts.
      {
        protocol: "https",
        hostname: "selorg-product-images.s3.ap-south-1.amazonaws.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "d28izrv1rzt34w.cloudfront.net",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "cdn.selorg.com",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        pathname: "/uploads/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        pathname: "/uploads/**",
      },
    ],
  },
  async headers() {
    const serviceWorker = {
      source: "/sw.js",
      headers: [
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        { key: "Service-Worker-Allowed", value: "/" },
      ],
    };
    if (process.env.NODE_ENV !== "production") return [serviceWorker];
    return [
      serviceWorker,
      {
        source: "/:path*",
        headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy() }],
      },
    ];
  },
};

export default nextConfig;

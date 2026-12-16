import type { NextConfig } from "next";
import { assertProductionApiBase } from "./src/lib/apiBase";

assertProductionApiBase(process.env.NEXT_PUBLIC_API_BASE_URL);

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
  experimental: {
    agentUpgrade: "security",
  },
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
  async redirects() {
    // Old legal page paths → common routes used by all Selorg apps.
    return [
      {
        source: "/legal/terms",
        destination: "/terms-and-conditions",
        permanent: true,
      },
      {
        source: "/legal/privacy",
        destination: "/privacy-policy",
        permanent: true,
      },
    ];
  },
  async headers() {
    const serviceWorker = {
      source: "/sw.js",
      headers: [
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        { key: "Service-Worker-Allowed", value: "/" },
      ],
    };
    return [serviceWorker];
  },
};

export default nextConfig;

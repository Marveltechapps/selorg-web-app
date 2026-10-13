import type { NextConfig } from "next";
import { assertProductionApiBase } from "./src/lib/apiBase";
import { brandEnvProblems, resolveBrandKey } from "./src/brands/select";
import { contentSecurityPolicy, imageRemotePatterns } from "./src/brands/securityHeaders";

assertProductionApiBase(process.env.NEXT_PUBLIC_API_BASE_URL);

const BRAND = resolveBrandKey(process.env.BRAND);
const brandProblems = brandEnvProblems(BRAND, process.env, process.env.NODE_ENV === "production");
if (brandProblems.length) throw new Error(brandProblems.join("\n"));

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
  turbopack: {
    // Only the selected brand's module is bundled.
    resolveAlias: { "@brand/active": `./src/brands/${BRAND}/index.ts` },
  },
  images: {
    remotePatterns: imageRemotePatterns(BRAND, process.env),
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
        headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy(BRAND, process.env) }],
      },
    ];
  },
};

export default nextConfig;

// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { contentSecurityPolicy, imageRemotePatterns } from "./securityHeaders";
import { brandEnvProblems } from "./select";
// @ts-expect-error - plain .mjs build script without type declarations
import { modeFor, partnerChildEnv } from "../../scripts/brand-env.mjs";

/** The policy next.config.ts produced before brands were introduced. */
const SELORG_CSP_BEFORE = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "script-src 'self' 'unsafe-inline' https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://maps.googleapis.com https://maps.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://cdn.selorg.com https://d28izrv1rzt34w.cloudfront.net https://images.pexels.com https://flagcdn.com https://selorg-product-images.s3.ap-south-1.amazonaws.com https://maps.gstatic.com https://maps.googleapis.com https://*.google.com https://*.googleapis.com https://*.gstatic.com https://*.ggpht.com https://tile.openstreetmap.org https://*.tile.openstreetmap.org",
  "font-src 'self' data: https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://fonts.gstatic.com",
  "connect-src 'self' https://api.selorg.com wss://api.selorg.com https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://maps.googleapis.com https://maps.gstatic.com",
  "frame-src 'self' https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://www.google.com https://maps.google.com https://www.youtube-nocookie.com https://www.youtube.com",
  "media-src 'self' blob: https://cdn.selorg.com https://d28izrv1rzt34w.cloudfront.net https://selorg-product-images.s3.ap-south-1.amazonaws.com",
  "worker-src 'self' blob:",
].join("; ");

describe("security headers", () => {
  it("Selorg CSP is byte-identical to the previous policy", () => {
    expect(contentSecurityPolicy("selorg", {})).toBe(SELORG_CSP_BEFORE);
    expect(contentSecurityPolicy("selorg", { NEXT_PUBLIC_API_BASE_URL: "https://api.selorg.com/api/v1/customer" })).toBe(SELORG_CSP_BEFORE);
  });

  it("a partner CSP has no Selorg host and uses its own API and media", () => {
    const csp = contentSecurityPolicy("sodakku", {
      NEXT_PUBLIC_API_BASE_URL: "https://api.sodakku.example/api/v1/customer",
      BRAND_MEDIA_HOSTS: "cdn.sodakku.example",
    });
    expect(csp).not.toMatch(/selorg/i);
    expect(csp).not.toContain("d28izrv1rzt34w.cloudfront.net");
    expect(csp).toContain("connect-src 'self' https://api.sodakku.example wss://api.sodakku.example ");
    expect(csp).toContain("media-src 'self' blob: https://cdn.sodakku.example");
  });

  it("a partner with no API configured gets no API origin at all", () => {
    const csp = contentSecurityPolicy("sodakku", {});
    expect(csp).not.toMatch(/selorg/i);
    expect(csp).toContain("connect-src 'self' https://www.paynimo.com");
  });

  it("image hosts: Selorg unchanged, partner never proxies Selorg buckets", () => {
    expect(imageRemotePatterns("selorg", {}).map((p) => p.hostname)).toEqual([
      "images.pexels.com",
      "selorg-product-images.s3.ap-south-1.amazonaws.com",
      "d28izrv1rzt34w.cloudfront.net",
      "cdn.selorg.com",
      "localhost",
      "127.0.0.1",
    ]);
    const partner = imageRemotePatterns("sodakku", { BRAND_MEDIA_HOSTS: "https://cdn.sodakku.example/, img.sodakku.example" });
    expect(partner.map((p) => p.hostname)).toEqual(["images.pexels.com", "cdn.sodakku.example", "img.sodakku.example", "localhost", "127.0.0.1"]);
  });
});

describe("brandEnvProblems", () => {
  it("never blocks Selorg", () => {
    expect(brandEnvProblems("selorg", {}, true)).toEqual([]);
  });

  it("a partner production build needs its own API and no Selorg media", () => {
    expect(brandEnvProblems("sodakku", {}, true)).toHaveLength(1);
    expect(brandEnvProblems("sodakku", {}, false)).toEqual([]);
    expect(brandEnvProblems("sodakku", { NEXT_PUBLIC_API_BASE_URL: "https://api.selorg.com/x" }, true)).toHaveLength(1);
    expect(brandEnvProblems("sodakku", { NEXT_PUBLIC_API_BASE_URL: "https://api.sodakku.example", BRAND_MEDIA_HOSTS: "cdn.selorg.com" }, true)).toHaveLength(1);
    expect(brandEnvProblems("sodakku", { NEXT_PUBLIC_API_BASE_URL: "https://api.sodakku.example" }, true)).toEqual([]);
  });
});

describe("with-brand env loader", () => {
  const roots: string[] = [];
  afterAll(() => roots.forEach((r) => fs.rmSync(r, { recursive: true, force: true })));
  function project(files: Record<string, string>): string {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "web-brand-"));
    roots.push(root);
    for (const [rel, body] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
      fs.writeFileSync(path.join(root, rel), body);
    }
    return root;
  }
  const SELORG = {
    ".env.local": "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=selorg-maps\nNEXT_ALLOWED_DEV_ORIGINS=192.168.1.5\n",
    ".env.production": "NEXT_PUBLIC_API_BASE_URL=https://api.selorg.com/api/v1/customer\n",
  };

  it("picks the mode from the Next command", () => {
    expect(modeFor("next", ["dev"])).toBe("development");
    expect(modeFor("next", ["build"])).toBe("production");
    expect(modeFor("next", ["start"])).toBe("production");
  });

  it("partner values win; Selorg-only keys are pinned to empty; brand-neutral keys inherit", () => {
    const root = project({
      ...SELORG,
      "env/sodakku/.env": "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=sodakku-maps\n",
      "env/sodakku/.env.production": "NEXT_PUBLIC_API_BASE_URL=https://api.sodakku.example/api/v1/customer\n",
    });
    const r = partnerChildEnv({ brand: "sodakku", mode: "production", root });
    expect(r.errors).toEqual([]);
    expect(r.env.NEXT_PUBLIC_API_BASE_URL).toBe("https://api.sodakku.example/api/v1/customer");
    expect(r.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY).toBe("sodakku-maps");
    expect(r.env.NEXT_ALLOWED_DEV_ORIGINS).toBe("192.168.1.5");
    expect(fs.readFileSync(path.join(root, ".env.production"), "utf8")).toBe(SELORG[".env.production"]);
  });

  it("a missing partner Maps key is blanked, not taken from Selorg", () => {
    const root = project({ ...SELORG, "env/sodakku/.env.production": "NEXT_PUBLIC_API_BASE_URL=https://api.sodakku.example\n" });
    const r = partnerChildEnv({ brand: "sodakku", mode: "production", root });
    expect(r.errors).toEqual([]);
    expect(r.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY).toBe("");
    expect(r.pinned).toContain("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY");
  });

  it("a key set in the shell for Selorg is also blanked for the partner", () => {
    const root = project({ "env/sodakku/.env.production": "NEXT_PUBLIC_API_BASE_URL=https://api.sodakku.example\n" });
    const r = partnerChildEnv({ brand: "sodakku", mode: "production", root, baseEnv: { NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: "shell" } });
    expect(r.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY).toBe("");
  });

  it.each([
    [{}, "nothing is inherited from Selorg"],
    [{ "env/sodakku/.env.production": "NEXT_PUBLIC_API_BASE_URL=\n" }, "required for sodakku in production"],
    [{ "env/sodakku/.env.production": "NEXT_PUBLIC_API_BASE_URL=https://api.selorg.com/api/v1/customer\n" }, "reuses the Selorg value"],
    [{ "env/sodakku/.env.production": "NEXT_PUBLIC_API_BASE_URL=https://dev-api.selorg.com/x\n" }, "points at a Selorg host"],
    [{ "env/sodakku/.env.production": "NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:3333/api\n" }, "public https URL in production"],
    [{ "env/sodakku/.env": "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=selorg-maps\nNEXT_PUBLIC_API_BASE_URL=https://api.sodakku.example\n" }, "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY reuses"],
  ])("refuses %#", (files, message) => {
    const root = project({ ...SELORG, ...files });
    const r = partnerChildEnv({ brand: "sodakku", mode: "production", root });
    expect(r.errors.join("\n")).toContain(message);
    expect(r.errors.join("\n")).not.toContain("selorg-maps");
    expect(r.errors.join("\n")).not.toContain("api.selorg.com");
  });

  it("development does not require a production URL", () => {
    const root = project({ ...SELORG, "env/sodakku/.env": "BRAND=sodakku\n" });
    expect(partnerChildEnv({ brand: "sodakku", mode: "development", root }).errors).toEqual([]);
  });
});

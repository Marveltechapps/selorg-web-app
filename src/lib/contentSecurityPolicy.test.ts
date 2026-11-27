import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "./contentSecurityPolicy";

describe("contentSecurityPolicy", () => {
  it("allows Paynimo checkout scripts and bank payment frames", () => {
    const policy = contentSecurityPolicy("abc");
    expect(policy).toContain("'nonce-abc'");
    expect(policy).toContain("https://www.paynimo.com");
    expect(policy).toContain("https://*.worldline.com");
    expect(policy).toContain("https://www.tpsl-india.in");
    expect(policy).toContain(
      "frame-src 'self' https://www.paynimo.com https://*.paynimo.com https://www.worldline.com https://*.worldline.com https://www.tpsl-india.in https://*.tpsl-india.in https://www.google.com https://maps.google.com https://maps.googleapis.com https://www.youtube.com https://www.youtube-nocookie.com",
    );
    expect(policy).not.toMatch(/frame-src 'self' https:(?:;|\s|$)/);
    expect(policy).not.toContain("script-src 'self' https:");
    expect(policy).not.toContain("router.project-osrm.org");
    expect(policy).not.toContain("api.postalpincode.in");
    expect(policy).not.toMatch(/connect-src[^;]*\s\*/);
    expect(policy).toContain("https://maps.googleapis.com");
    expect(policy).toContain("'nonce-abc'");
  });

  it("keeps browser fetches on the API origin instead of public demo services", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const files = [
      "src/components/orders/GoogleDeliveryMap.tsx",
      "src/services/locationService.ts",
    ];
    for (const file of files) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source).not.toContain("router.project-osrm.org");
      expect(source).not.toContain("api.postalpincode.in");
    }
    const location = readFileSync(resolve(process.cwd(), "src/services/locationService.ts"), "utf8");
    expect(location).toContain("/locations/pincode/");
    expect(location).toContain("/locations/driving-route");
  });
});

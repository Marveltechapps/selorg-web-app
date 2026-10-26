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
  });
});

import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "./contentSecurityPolicy";

describe("contentSecurityPolicy", () => {
  it("allows Paynimo checkout scripts and bank payment frames", () => {
    const policy = contentSecurityPolicy("abc");
    expect(policy).toContain("'nonce-abc'");
    expect(policy).toContain("https://www.paynimo.com");
    expect(policy).toContain("https://*.worldline.com");
    expect(policy).toContain("https://www.tpsl-india.in");
    expect(policy).toContain("frame-src 'self' https:");
    expect(policy).not.toContain("script-src 'self' https:");
  });
});

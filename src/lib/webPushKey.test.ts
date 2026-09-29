import { describe, expect, it } from "vitest";
import { urlBase64ToUint8Array } from "./webPushKey";

describe("urlBase64ToUint8Array", () => {
  it("decodes a URL-safe VAPID public key to 65 bytes", () => {
    const key = "BPYfWLAnS6rtIR7eOlA1X14yI5bibKjbT00RoYzFSFEe62eA4UYJ6XgqYmss2oIcylJdPcfQpQ6cSyuzpO1rlNA";
    const bytes = urlBase64ToUint8Array(key);
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes.length).toBe(65);
    expect(bytes[0]).toBe(0x04);
  });
});

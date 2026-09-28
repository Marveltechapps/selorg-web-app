import { describe, expect, it } from "vitest";
import { assertProductionApiBase, isLoopbackApiUrl } from "./apiBase";

describe("assertProductionApiBase", () => {
  it("rejects a missing or loopback API origin in production", () => {
    expect(() => assertProductionApiBase(undefined, "production")).toThrow(/NEXT_PUBLIC_API_BASE_URL/);
    expect(() => assertProductionApiBase("http://localhost:3333", "production")).toThrow(
      /NEXT_PUBLIC_API_BASE_URL/,
    );
    expect(() => assertProductionApiBase("http://127.0.0.1:3333", "production")).toThrow(
      /NEXT_PUBLIC_API_BASE_URL/,
    );
  });

  it("allows a public origin, and any origin outside production", () => {
    expect(isLoopbackApiUrl("https://api.selorg.com")).toBe(false);
    expect(() => assertProductionApiBase("https://api.selorg.com", "production")).not.toThrow();
    expect(() => assertProductionApiBase(undefined, "development")).not.toThrow();
  });
});

import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "./safeRedirect";

describe("safeRedirectPath", () => {
  it("keeps in-app paths, including query and hash", () => {
    expect(safeRedirectPath("/checkout")).toBe("/checkout");
    expect(safeRedirectPath("/orders/abc?tab=1")).toBe("/orders/abc?tab=1");
    expect(safeRedirectPath("/help#chat")).toBe("/help#chat");
    expect(safeRedirectPath(encodeURIComponent("/account/profile"))).toBe("/account/profile");
  });

  it("falls back to home for missing, external, or auth targets", () => {
    expect(safeRedirectPath(null)).toBe("/");
    expect(safeRedirectPath("")).toBe("/");
    expect(safeRedirectPath("https://evil.example")).toBe("/");
    expect(safeRedirectPath("//evil.example")).toBe("/");
    expect(safeRedirectPath("/auth?redirect=/checkout")).toBe("/");
  });
});

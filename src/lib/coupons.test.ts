import { describe, expect, it } from "vitest";
import { evaluateCoupon } from "./coupons";

describe("evaluateCoupon", () => {
  it("rejects unknown codes and signals the caller to clear any existing coupon", () => {
    const result = evaluateCoupon("NOTREAL", 1000);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("invalid");
      expect(result.keepExisting).toBe(false);
    }
  });

  it("rejects below-minimum orders but tells the caller to keep any existing coupon", () => {
    const result = evaluateCoupon("fresh50", 100);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("below-minimum");
      expect(result.keepExisting).toBe(true);
    }
  });

  it("applies a flat-amount coupon once the minimum is met", () => {
    const result = evaluateCoupon("FRESH50", 500);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.applied).toEqual({ code: "FRESH50", amount: 50 });
    }
  });

  it("applies a percentage coupon capped at its max discount", () => {
    // ORGANIC15: 15% off, cap ₹150, min ₹699
    const result = evaluateCoupon("ORGANIC15", 2000);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.applied.amount).toBe(150); // 15% of 2000 = 300, capped at 150
    }
  });

  it("is case-insensitive and trims whitespace", () => {
    const result = evaluateCoupon("  selorg10  ", 200);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.applied.code).toBe("SELORG10");
    }
  });
});

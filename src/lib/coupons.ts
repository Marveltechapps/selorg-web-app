import type { AppliedCoupon, Coupon } from "@/types";
import { COUPONS } from "./data/catalog";

export type CouponResult =
  | { ok: true; applied: AppliedCoupon; message: string }
  | { ok: false; reason: "invalid" | "below-minimum"; message: string; keepExisting: boolean };

/** Mirrors source `applyCoupon`: below-minimum leaves any existing applied coupon untouched. */
export function evaluateCoupon(codeInput: string, subtotal: number): CouponResult {
  const code = codeInput.trim().toUpperCase();
  const coupon = COUPONS.find((c) => c.code === code);

  if (!coupon) {
    return {
      ok: false,
      reason: "invalid",
      message: "Invalid coupon code",
      keepExisting: false,
    };
  }

  if (coupon.min && subtotal < coupon.min) {
    return {
      ok: false,
      reason: "below-minimum",
      message: `Add ₹${coupon.min - subtotal} more to use ${code}`,
      keepExisting: true,
    };
  }

  const amount = couponAmount(coupon, subtotal);
  return {
    ok: true,
    applied: { code, amount },
    message: `${code} applied · you saved ₹${amount}`,
  };
}

function couponAmount(coupon: Coupon, subtotal: number): number {
  if (coupon.flat) return coupon.flat;
  const pct = coupon.pct ?? 0;
  return Math.min(Math.round((subtotal * pct) / 100), coupon.max ?? Infinity);
}

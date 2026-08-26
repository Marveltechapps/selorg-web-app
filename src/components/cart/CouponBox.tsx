"use client";

import { Tag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import { COUPONS } from "@/lib/data/catalog";

export function CouponBox() {
  const { coupon, setCoupon, couponApplied, applyCoupon, removeCoupon } = useCart();
  const { showToast } = useUI();

  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <h3 className="mb-3 text-sm font-extrabold">Apply coupon</h3>

      {couponApplied ? (
        <div className="flex items-center justify-between rounded-xl border border-dashed border-accent bg-accent-tint px-3.5 py-2.5">
          <span className="text-[13px] font-extrabold text-accent-dark">✓ {couponApplied.code} applied</span>
          <button onClick={removeCoupon} className="text-xs font-bold text-warn">
            Remove
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-2">
            <input
              value={coupon}
              onChange={(e) => setCoupon(e.target.value)}
              placeholder="Enter code"
              className="h-11 flex-1 rounded-xl border border-line px-3.5 text-sm font-semibold uppercase outline-none focus:border-accent"
            />
            <button
              onClick={() => applyCoupon()}
              className="rounded-xl bg-accent-dark px-4 text-sm font-bold text-white"
            >
              Apply
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {COUPONS.map((c) => (
              <button
                key={c.code}
                onClick={() => {
                  setCoupon(c.code);
                  void navigator.clipboard?.writeText(c.code);
                  showToast(`Copied ${c.code}`);
                }}
                className="flex items-center gap-1 rounded-[7px] border border-dashed border-[#c9ccc0] bg-[#f4f4ef] px-2.5 py-1.5 text-[11px] font-extrabold tracking-wide"
              >
                <Tag size={11} /> {c.code}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

"use client";

import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import { useCouponList } from "@/hooks/useCouponList";
import { copyText } from "@/lib/clipboard";
import { formatMoney } from "@/lib/money";

export function CouponBox({ applyOnSelect = false }: { applyOnSelect?: boolean }) {
  const { coupon, setCoupon, couponApplied, applyCoupon, removeCoupon, totals } = useCart();
  const { showToast } = useUI();
  const { coupons } = useCouponList(totals.sub);

  const handleCopyChip = async (code: string) => {
    setCoupon(code);
    const ok = await copyText(code);
    showToast(ok ? `Copied ${code}` : "Could not copy — code filled in the box");
  };

  return (
    <div className="rounded-2xl border border-line bg-white px-5 py-[18px]">
      <h3 className="mb-2.5 text-sm font-extrabold">Apply coupon</h3>

      {couponApplied ? (
        <div className="flex items-center justify-between rounded-[11px] border border-dashed border-accent bg-accent-tint px-[14px] py-[11px]">
          <span className="text-[13px] font-extrabold text-accent-dark">
            ✓ {couponApplied.code} applied
            {totals.couponAmt > 0 ? ` · −${formatMoney(totals.couponAmt)}` : ""}
            {couponApplied.isCashback ? " · cashback after delivery" : ""}
          </span>
          <button type="button" onClick={removeCoupon} className="cursor-pointer text-xs font-bold text-warn">
            Remove
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-2">
            <input
              value={coupon}
              maxLength={24}
              autoCapitalize="characters"
              onChange={(e) => setCoupon(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24))}
              placeholder="Enter code"
              className="h-11 flex-1 rounded-[11px] border-[1.5px] border-line px-3.5 text-sm font-semibold uppercase outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={() => applyCoupon()}
              className="cursor-pointer rounded-[11px] bg-accent-dark px-[18px] text-[13.5px] font-bold text-white transition hover:opacity-90 active:scale-[0.98]"
            >
              Apply
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {coupons.map((c) => (
              <button
                type="button"
                key={c.code}
                onClick={() => {
                  if (applyOnSelect) {
                    setCoupon(c.code);
                    applyCoupon(c.code);
                    return;
                  }
                  void handleCopyChip(c.code);
                }}
                className="relative z-10 cursor-pointer rounded-[7px] border border-dashed border-[#c9ccc0] bg-[#f4f4ef] px-[9px] py-[5px] text-[11px] font-extrabold tracking-wide transition hover:border-accent hover:bg-accent-tint active:scale-[0.98]"
                title={`Copy ${c.code}`}
              >
                {c.code}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

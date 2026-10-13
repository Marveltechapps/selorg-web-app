"use client";

import { useUI } from "@/context/UIContext";
import { useCouponList } from "@/hooks/useCouponList";
import { copyText } from "@/lib/clipboard";

export function CouponStrip() {
  const { showToast } = useUI();
  const { coupons } = useCouponList();

  if (coupons.length === 0) return null;

  const handleCopy = async (code: string) => {
    const ok = await copyText(code);
    showToast(ok ? `${code} copied` : "Could not copy — select the code manually");
  };

  return (
    <div className="grid grid-cols-1 gap-4 pdp:grid-cols-3">
      {coupons.map((c, i) => (
        <div
          key={`${c.code}-${i}`}
          className="relative z-0 flex flex-wrap items-center justify-between gap-3 rounded-app border-[1.5px] border-dashed border-accent bg-accent-tint px-5 py-[18px]"
        >
          <div className="min-w-0">
            <div className="text-base font-extrabold text-accent-dark">{c.desc}</div>
            <div className="mt-0.5 text-[12.5px] text-muted">{c.cond}</div>
            <button
              type="button"
              onClick={() => void handleCopy(c.code)}
              className="relative z-10 mt-2 inline-block cursor-pointer rounded-[7px] bg-white px-2.5 py-1 text-xs font-extrabold tracking-[1px] transition hover:ring-2 hover:ring-accent/30"
              aria-label={`Copy code ${c.code}`}
              title="Copy code"
            >
              {c.code}
            </button>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy(c.code)}
            className="relative z-10 shrink-0 cursor-pointer whitespace-nowrap rounded-[10px] bg-accent px-3.5 py-[9px] text-[12.5px] font-bold text-on-accent shadow-sm transition hover:bg-accent-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/25"
          >
            Copy code
          </button>
        </div>
      ))}
    </div>
  );
}

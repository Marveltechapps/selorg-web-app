"use client";

import { Copy } from "lucide-react";
import { useUI } from "@/context/UIContext";
import { COUPONS } from "@/lib/data/catalog";

export function CouponStrip() {
  const { showToast } = useUI();

  return (
    <div className="no-scrollbar flex gap-3 overflow-x-auto">
      {COUPONS.map((c) => (
        <div
          key={c.code}
          className="flex min-w-[240px] shrink-0 items-center justify-between gap-3 rounded-2xl border border-dashed border-accent/50 bg-accent-tint p-4"
        >
          <div>
            <div className="text-sm font-extrabold text-accent-dark">{c.code}</div>
            <div className="text-xs text-muted">{c.desc}</div>
            <div className="text-[11px] text-muted">{c.cond}</div>
          </div>
          <button
            onClick={() => {
              void navigator.clipboard?.writeText(c.code);
              showToast(`Copied ${c.code}`);
            }}
            className="flex items-center gap-1 rounded-lg bg-accent px-3 py-2 text-xs font-bold text-white"
          >
            <Copy size={13} /> Copy
          </button>
        </div>
      ))}
    </div>
  );
}

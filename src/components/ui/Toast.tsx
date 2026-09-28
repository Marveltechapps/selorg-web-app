"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useUI } from "@/context/UIContext";

export function Toast() {
  const { toast } = useUI();
  if (!toast) return null;

  const warn = /only \d+|limit|maximum|out of stock|could not/i.test(toast.message);

  return (
    <div
      key={toast.id}
      role="status"
      className="pointer-events-none fixed left-1/2 z-[80] flex w-[min(92vw,420px)] -translate-x-1/2 items-center gap-2.5 rounded-2xl bg-ink px-5 py-3.5 text-sm font-bold text-white shadow-2xl animate-toastIn bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] min-[861px]:bottom-8"
    >
      {warn ? (
        <AlertCircle size={18} className="shrink-0 text-[#ffb4a2]" />
      ) : (
        <CheckCircle2 size={18} className="shrink-0 text-accent-tint" />
      )}
      <span className="min-w-0 leading-snug">{toast.message}</span>
    </div>
  );
}

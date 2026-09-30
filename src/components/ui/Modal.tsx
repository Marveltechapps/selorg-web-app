"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
  className,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md";
  className?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-3 animate-fadeIn sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        className={cn(
          "flex w-full max-h-[min(92dvh,720px)] flex-col overflow-hidden bg-white shadow-2xl animate-popIn",
          size === "sm"
            ? "max-w-[340px] rounded-[16px] p-3.5"
            : "max-w-md rounded-[16px] p-4 sm:rounded-[20px] sm:p-6",
          className,
        )}
      >
        {title ? (
          <div className="mb-2 flex shrink-0 items-center justify-between">
            <h2 className={cn("font-extrabold", size === "sm" ? "text-[15px]" : "text-base sm:text-lg")}>{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-full p-1.5 text-muted hover:bg-black/5"
            >
              <X size={18} />
            </button>
          </div>
        ) : null}
        <div className="min-h-0 flex-auto overflow-y-auto overscroll-contain">{children}</div>
        {footer ? <div className="shrink-0 bg-white pt-3">{footer}</div> : null}
      </div>
    </div>
  );
}

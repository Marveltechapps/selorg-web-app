"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Star, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatOrderRef } from "@/lib/orders";
import type { DecoratedOrder } from "@/types";

const CONFETTI = [
  { x: "-36px", color: "var(--color-accent)", delay: "0s", left: "8%", size: 10 },
  { x: "18px", color: "#c98a3a", delay: "0.35s", left: "18%", size: 8 },
  { x: "-12px", color: "#7aa84a", delay: "0.7s", left: "28%", size: 12 },
  { x: "28px", color: "#e7b15a", delay: "0.15s", left: "40%", size: 9 },
  { x: "-22px", color: "var(--color-accent-dark)", delay: "1.1s", left: "52%", size: 11 },
  { x: "14px", color: "#d4784a", delay: "0.5s", left: "63%", size: 8 },
  { x: "-30px", color: "var(--color-accent)", delay: "0.9s", left: "74%", size: 10 },
  { x: "20px", color: "#c98a3a", delay: "0.25s", left: "86%", size: 12 },
  { x: "-8px", color: "#7aa84a", delay: "1.4s", left: "94%", size: 8 },
];

export function HappyDeliveryScreen({
  order,
  rating,
  comment,
  submitting,
  onRating,
  onComment,
  onSubmit,
  onClose,
  onViewOrder,
}: {
  order: DecoratedOrder;
  rating: number;
  comment: string;
  submitting: boolean;
  onRating: (value: number) => void;
  onComment: (value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
  onViewOrder: () => void;
}) {
  const address = [order.addr.line, order.addr.area].filter(Boolean).join(", ");

  useEffect(() => {
    const main = document.getElementById("shop-main");
    const prevBody = document.body.style.overflow;
    const prevMain = main?.style.overflow ?? "";
    document.body.style.overflow = "hidden";
    if (main) main.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevBody;
      if (main) main.style.overflow = prevMain;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="happy-delivery-title"
      className="fixed inset-0 z-[75] overflow-y-auto bg-[#f4f8ee]"
    >
      <div className="relative flex min-h-dvh flex-col items-center justify-center px-5 py-16">
        {CONFETTI.map((piece) => (
          <span
            key={`${piece.left}-${piece.delay}`}
            className="animate-confetti-screen pointer-events-none absolute top-0 rounded-[2px]"
            style={{
              left: piece.left,
              width: piece.size,
              height: piece.size,
              background: piece.color,
              animationDelay: piece.delay,
              ["--confetti-x" as string]: piece.x,
            }}
          />
        ))}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink shadow-sm"
        >
          <X size={18} />
        </button>

        <div className="relative w-full max-w-[440px] text-center">
          <div className="relative mx-auto mb-6 h-[168px] w-[168px]">
            <span className="animate-ringPulse absolute inset-0 rounded-full bg-accent/30" />
            <span className="animate-ringPulse absolute inset-3 rounded-full bg-accent/20 [animation-delay:0.4s]" />
            <div className="animate-happyPop absolute inset-6 flex items-center justify-center rounded-full bg-white shadow-[0_16px_40px_rgb(var(--brand-shadow-rgb)/0.18)]">
              <HappyScene />
            </div>
          </div>

          <p className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-accent-dark">
            Happy delivery
          </p>
          <h2
            id="happy-delivery-title"
            className="mt-2 font-sans text-[32px] font-extrabold leading-tight tracking-[-0.8px] sm:text-[40px]"
          >
            Your order has arrived
          </h2>
          <p className="mx-auto mt-3 max-w-[340px] text-[15px] leading-relaxed text-muted">
            {formatOrderRef(order)} is at your door
            {address ? ` · ${address}` : ""}. Enjoy the fresh pick.
          </p>

          <div className="mt-8 rounded-[22px] border border-[#d7e4c8] bg-white px-5 py-5 text-left shadow-[0_12px_32px_-18px_rgba(20,24,16,0.35)]">
            <h3 className="mb-3 text-center text-sm font-extrabold">How was the delivery?</h3>
            <div className="mb-3 flex justify-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  onClick={() => onRating(n)}
                  className={n <= rating ? "text-warn" : "text-line"}
                >
                  <Star size={28} fill={n <= rating ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
            <textarea
              value={comment}
              maxLength={500}
              onChange={(e) => onComment(e.target.value.slice(0, 500))}
              placeholder="Tell us what you loved…"
              className="mb-3 w-full rounded-xl border border-line p-3 text-sm outline-none focus:border-accent"
              rows={2}
            />
            <Button className="w-full" disabled={submitting || rating < 1} onClick={onSubmit}>
              {submitting ? "Sending…" : "Rate this delivery"}
            </Button>
            <button
              type="button"
              onClick={onViewOrder}
              className="mt-3 block w-full text-center text-[13px] font-bold text-accent-dark"
            >
              View order
            </button>
            <Link href="/" onClick={onClose} className="mt-2 block text-center text-[13px] font-bold text-muted">
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function HappyScene() {
  return (
    <svg viewBox="0 0 88 88" className="animate-happyFloat h-[72px] w-[72px]" aria-hidden>
      <circle cx="44" cy="44" r="40" style={{ fill: "var(--color-accent-tint)" }} />
      <path d="M18 58c8 10 44 10 52 0" fill="none" stroke="#c5d7ae" strokeWidth="3" strokeLinecap="round" />
      <rect x="28" y="34" width="32" height="26" rx="6" style={{ fill: "var(--color-accent)" }} />
      <path d="M28 40h32" style={{ stroke: "var(--color-accent-hover)" }} strokeWidth="2" />
      <path d="M36 34c0-6 4-10 8-10s8 4 8 10" fill="none" style={{ stroke: "var(--color-accent-hover)" }} strokeWidth="3" strokeLinecap="round" />
      <path d="M38 48l4 4 8-9" fill="none" style={{ stroke: "var(--color-on-accent)" }} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="22" cy="28" r="4" fill="#c98a3a" />
      <circle cx="66" cy="26" r="3.2" fill="#7aa84a" />
    </svg>
  );
}

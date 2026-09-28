"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatOrderRef } from "@/lib/orders";
import type { DecoratedOrder } from "@/types";

const CONFETTI = [
  { x: "-28px", color: "#5E8C3A", delay: "0s", left: "18%" },
  { x: "22px", color: "#c98a3a", delay: "0.2s", left: "32%" },
  { x: "-14px", color: "#7aa84a", delay: "0.45s", left: "48%" },
  { x: "30px", color: "#e7b15a", delay: "0.15s", left: "62%" },
  { x: "-24px", color: "#446a20", delay: "0.6s", left: "74%" },
  { x: "16px", color: "#d4784a", delay: "0.35s", left: "86%" },
];

export function HappyDeliveryScreen({
  order,
  rating,
  comment,
  submitting,
  onRating,
  onComment,
  onSubmit,
}: {
  order: DecoratedOrder;
  rating: number;
  comment: string;
  submitting: boolean;
  onRating: (value: number) => void;
  onComment: (value: string) => void;
  onSubmit: () => void;
}) {
  const address = [order.addr.line, order.addr.area].filter(Boolean).join(", ");

  return (
    <div className="overflow-hidden rounded-app border border-[#d7e4c8] bg-white">
      <div className="relative bg-gradient-to-b from-[#e7f2da] via-[#f4f8ee] to-white px-6 pb-6 pt-8 text-center">
        {CONFETTI.map((piece) => (
          <span
            key={`${piece.left}-${piece.delay}`}
            className="animate-confetti absolute top-6 h-2.5 w-2.5 rounded-[2px]"
            style={{
              left: piece.left,
              background: piece.color,
              animationDelay: piece.delay,
              ["--confetti-x" as string]: piece.x,
            }}
          />
        ))}

        <div className="relative mx-auto mb-4 h-[148px] w-[148px]">
          <span className="animate-ringPulse absolute inset-0 rounded-full bg-accent/30" />
          <span className="animate-ringPulse absolute inset-3 rounded-full bg-accent/20 [animation-delay:0.4s]" />
          <div className="animate-happyPop absolute inset-6 flex items-center justify-center rounded-full bg-white shadow-[0_12px_30px_rgba(68,106,32,0.18)]">
            <HappyScene />
          </div>
        </div>

        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-accent-dark">
          Happy delivery
        </p>
        <h2 className="mt-1 font-sans text-[26px] font-extrabold tracking-[-0.6px]">
          Your order has arrived
        </h2>
        <p className="mx-auto mt-2 max-w-[280px] text-[13.5px] leading-relaxed text-muted">
          {formatOrderRef(order)} is at your door
          {address ? ` · ${address}` : ""}. Enjoy the fresh pick.
        </p>
      </div>

      <div className="border-t border-line px-6 py-5">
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
              <Star size={26} fill={n <= rating ? "currentColor" : "none"} />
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
        <Link
          href="/"
          className="mt-3 block text-center text-[13px] font-bold text-accent-dark"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

function HappyScene() {
  return (
    <svg viewBox="0 0 88 88" className="animate-happyFloat h-[72px] w-[72px]" aria-hidden>
      <circle cx="44" cy="44" r="40" fill="#eef4e6" />
      <path d="M18 58c8 10 44 10 52 0" fill="none" stroke="#c5d7ae" strokeWidth="3" strokeLinecap="round" />
      <rect x="28" y="34" width="32" height="26" rx="6" fill="#5E8C3A" />
      <path d="M28 40h32" stroke="#446a20" strokeWidth="2" />
      <path d="M36 34c0-6 4-10 8-10s8 4 8 10" fill="none" stroke="#446a20" strokeWidth="3" strokeLinecap="round" />
      <path d="M38 48l4 4 8-9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="22" cy="28" r="4" fill="#c98a3a" />
      <circle cx="66" cy="26" r="3.2" fill="#7aa84a" />
    </svg>
  );
}

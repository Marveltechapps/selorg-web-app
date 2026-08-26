"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Copy, Landmark } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import { BANK_OFFERS, OFFER_FAQ } from "@/lib/constants";
import { BANNERS, COUPONS } from "@/lib/data/catalog";

export function OffersClient() {
  const router = useRouter();
  const { couponApplied, setCoupon, applyCoupon } = useCart();
  const { showToast } = useUI();

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-8">
      <button
        onClick={() => router.back()}
        className="mb-4 flex items-center gap-1.5 text-sm font-bold text-muted hover:text-accent-dark"
      >
        <ArrowLeft size={16} /> Back
      </button>

      <div className="mb-8 rounded-2xl bg-gradient-to-br from-accent to-accent-dark p-8 text-white">
        <h1 className="font-sans text-2xl font-extrabold sm:text-3xl">Offers &amp; Coupons</h1>
        <p className="mt-1.5 text-sm opacity-90">Save more on every order with these deals</p>
      </div>

      <h2 className="mb-3 text-lg font-extrabold">Coupon codes</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {COUPONS.map((c) => {
          const applied = couponApplied?.code === c.code;
          return (
            <div
              key={c.code}
              className="flex flex-col gap-2 rounded-2xl border border-dashed border-accent/50 bg-accent-tint p-4"
            >
              <div className="text-sm font-extrabold text-accent-dark">{c.code}</div>
              <div className="text-xs text-muted">{c.desc}</div>
              <div className="text-[11px] text-muted">{c.cond}</div>
              <div className="mt-1 flex gap-2">
                {applied ? (
                  <span className="text-[13px] font-extrabold text-accent-dark">Applied</span>
                ) : (
                  <button
                    onClick={() => {
                      setCoupon(c.code);
                      applyCoupon(c.code);
                    }}
                    className="rounded-lg bg-accent px-3.5 py-2 text-xs font-extrabold text-white"
                  >
                    Apply
                  </button>
                )}
                <button
                  onClick={() => {
                    void navigator.clipboard?.writeText(c.code);
                    showToast(`Copied ${c.code}`);
                  }}
                  className="flex items-center gap-1 rounded-lg border border-line px-3 py-2 text-xs font-bold"
                >
                  <Copy size={13} /> Copy
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-extrabold">Bank &amp; payment offers</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {BANK_OFFERS.map((b) => (
          <div key={b.title} className="flex items-start gap-3 rounded-2xl border border-line p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-tint text-accent-dark">
              <Landmark size={16} />
            </span>
            <div>
              <div className="text-[13px] font-extrabold">{b.title}</div>
              <div className="text-xs text-muted">{b.sub}</div>
            </div>
          </div>
        ))}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-extrabold">Deals by category</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {BANNERS.map((b) => (
          <Link
            key={b.cat}
            href={`/category/${b.cat}`}
            className="flex min-h-[150px] flex-col justify-center rounded-2xl p-6 text-white"
            style={{ background: b.bg }}
          >
            <span className="text-[11px] font-extrabold tracking-widest opacity-85">{b.title}</span>
            <div className="my-1.5 font-sans text-[28px] font-extrabold tracking-tight">{b.big}</div>
            <div className="text-[13.5px] opacity-90">{b.sub}</div>
            <span className="mt-3.5 w-fit rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-bold">
              Shop now →
            </span>
          </Link>
        ))}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-extrabold">Frequently asked questions</h2>
      <div className="flex flex-col divide-y divide-line rounded-2xl border border-line">
        {OFFER_FAQ.map((f) => (
          <details key={f.q} className="group p-4">
            <summary className="cursor-pointer text-[13.5px] font-bold marker:content-none">{f.q}</summary>
            <p className="mt-2 text-sm text-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

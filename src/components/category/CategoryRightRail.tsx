"use client";

import Link from "next/link";
import { Leaf, Lock, MessageCircle, Phone, RefreshCw, Truck } from "lucide-react";
import { useUI } from "@/context/UIContext";
import { RIDER_PROFILE } from "@/lib/constants";

const WHY_ITEMS = [
  { Icon: Leaf, title: "100% Organic", sub: "Certified & farm-sourced" },
  { Icon: Truck, title: "12-minute delivery", sub: "Fresh, at your door" },
  { Icon: RefreshCw, title: "Easy returns", sub: "On-delivery quality check" },
  { Icon: Lock, title: "Secure payments", sub: "Safe & encrypted" },
];

export function CategoryRightRail() {
  const { showToast } = useUI();

  return (
    <aside className="hidden xl:sticky xl:top-24 xl:flex xl:flex-col xl:gap-4 xl:self-start">
      <div className="rounded-2xl bg-[#20241c] p-5 text-white">
        <div className="font-sans text-[22px] font-extrabold tracking-[-0.5px]">Flat 10% OFF</div>
        <div className="mt-0.5 text-[13px] opacity-85">On your first order</div>
        <div className="my-3.5 rounded-[9px] border border-dashed border-white/50 px-3 py-2 text-[12.5px] font-bold">
          Use code: <b>SELORG10</b>
        </div>
        <Link
          href="/category/vegetables"
          className="block h-[42px] w-full rounded-[11px] bg-accent text-center text-sm font-extrabold leading-[42px] text-white"
        >
          Shop Now
        </Link>
      </div>

      <div className="rounded-2xl border border-line bg-white p-[18px]">
        <div className="mb-3.5 text-[15px] font-extrabold">Why shop on Selorg?</div>
        <div className="flex flex-col gap-3.5">
          {WHY_ITEMS.map(({ Icon, title, sub }) => (
            <div key={title} className="flex items-start gap-[11px]">
              <Icon size={17} className="mt-0.5 shrink-0 text-accent-dark" />
              <div>
                <div className="text-[13px] font-bold">{title}</div>
                <div className="text-[11.5px] text-muted">{sub}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-white p-[18px]">
        <div className="mb-1 text-[15px] font-extrabold">Need help?</div>
        <p className="mb-3 text-xs text-muted">We&apos;re here for you, every day.</p>
        <div className="flex flex-col gap-[9px] text-[12.5px] font-semibold">
          <button
            onClick={() => showToast("Support chat coming soon")}
            className="flex items-center gap-[9px] text-left text-accent-dark"
          >
            <MessageCircle size={15} /> Chat with us
          </button>
          <button
            onClick={() => showToast("Support chat coming soon")}
            className="flex items-center gap-[9px] text-left text-accent-dark"
          >
            <Phone size={15} /> {RIDER_PROFILE.phone}
          </button>
        </div>
      </div>
    </aside>
  );
}

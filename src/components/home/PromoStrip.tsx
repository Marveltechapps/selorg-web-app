"use client";

import {
  Leaf,
  Lock,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Truck,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useAppConfig } from "@/context/AppConfigContext";
import { useDelivery } from "@/context/DeliveryContext";
import { TRUST } from "@/lib/constants";
import { formatMoney } from "@/lib/money";

/** Trust badges are icon-by-position in the prototype (`['leaf','shield','bolt','refresh','lock','chat']`). */
const TRUST_ICONS: LucideIcon[] = [Leaf, ShieldCheck, Zap, RefreshCw, Lock, MessageCircle];

/**
 * The free-delivery threshold and the delivery promise are read from
 * `/bootstrap` and the delivery context rather than hardcoded — the static copy
 * advertised a ₹199 threshold while checkout actually applies the configured
 * one, so the homepage was promising a discount the cart would not honour.
 */
export function PromoStrip() {
  const { pricing } = useAppConfig();
  const { promiseText } = useDelivery();

  const tiles = [
    {
      icon: Truck,
      title: "Free delivery",
      sub: `On orders over ${formatMoney(pricing.freeDeliveryThreshold)}`,
      bg: "#eef4e6",
    },
    {
      icon: Zap,
      title: promiseText ? `Delivered in ${promiseText}` : "Fast delivery",
      sub: "Lightning-fast & fresh",
      bg: "#f4e7d1",
    },
    { icon: Leaf, title: "100% Organic", sub: "Certified & farm-sourced", bg: "#e9f1ec" },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 pdp:grid-cols-3">
      {tiles.map(({ icon: Icon, ...p }) => (
        <div
          key={p.title}
          className="flex items-center gap-3.5 rounded-app border border-line bg-white px-5 py-4"
        >
          <span
            className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl"
            style={{ background: p.bg }}
          >
            <Icon size={26} className="text-accent-dark" />
          </span>
          <div className="min-w-0">
            <div className="text-[15px] font-extrabold">{p.title}</div>
            <div className="mt-0.5 text-[12.5px] text-muted">{p.sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TrustGrid() {
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-3.5 xs:grid-cols-2 min-[861px]:grid-cols-3">
      {TRUST.map((t, i) => {
        const Icon = TRUST_ICONS[i] ?? Leaf;
        return (
          <div key={t.title} className="flex items-center gap-2.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-tint">
              <Icon size={22} className="text-accent-dark" />
            </span>
            <div className="min-w-0">
              <div className="text-[13.5px] font-extrabold">{t.title}</div>
              <div className="text-[11.5px] text-muted">{t.sub}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

"use client";

import Image from "next/image";
import { Gift, Leaf, Lock, RefreshCw, Truck, Zap, type LucideIcon } from "lucide-react";
import { useAppConfig } from "@/context/AppConfigContext";
import { useAuth } from "@/context/AuthContext";
import { useDeliveryEtaLabel } from "@/context/DeliveryContext";
import { formatMoney } from "@/lib/money";

interface Perk {
  Icon: LucideIcon;
  title: string;
  sub: string;
}

/** Photo hero behind the green scrim, exactly as the design source does
 *  (a different shot for the login and signup states). */
const HERO_PHOTO = {
  login: "https://images.pexels.com/photos/735536/pexels-photo-735536.jpeg?auto=compress&cs=tinysrgb&w=900",
  signup:
    "https://images.pexels.com/photos/33975355/pexels-photo-33975355.jpeg?auto=compress&cs=tinysrgb&w=900",
} as const;

export function AuthBrandPanel() {
  const { auth } = useAuth();
  const { pricing } = useAppConfig();
  // The auth route sits outside DeliveryProvider, so this reads the ETA when a
  // provider is present and returns null otherwise instead of throwing.
  const eta = useDeliveryEtaLabel();
  const isSignup = auth.mode === "signup";

  const perks: Perk[] = isSignup
    ? [
        { Icon: Gift, title: "Offers on every order", sub: "Apply a coupon at checkout" },
        {
          Icon: Zap,
          title: eta ? `Delivery in ${eta}` : "Fast delivery",
          sub: "Fresh produce, straight to you",
        },
        { Icon: Lock, title: "Secure & private", sub: "Your details are encrypted" },
      ]
    : [
        { Icon: Leaf, title: "100% certified organic", sub: "Sourced from trusted farms" },
        {
          Icon: Truck,
          title: `Free delivery over ${formatMoney(pricing.freeDeliveryThreshold)}`,
          sub: "No hidden charges, ever",
        },
        { Icon: RefreshCw, title: "Easy returns", sub: "Quality checked on delivery" },
      ];

  // Hidden by default and revealed on the same `min-[900px]` query the card's
  // two-column grid uses. Pairing it as `max-[899px]:hidden` instead leaves a gap
  // on fractional viewport widths (899.33px matches neither query), which showed
  // the brand panel stacked above the form inside the narrow single-column card.
  return (
    <div className="relative hidden min-h-[560px] flex-col justify-between overflow-hidden bg-accent p-[44px_40px] text-white min-[900px]:flex">
      <Image
        src={isSignup ? HERO_PHOTO.signup : HERO_PHOTO.login}
        alt=""
        fill
        sizes="470px"
        className="object-cover"
        priority
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(165deg,rgba(94,140,58,.93) 0%,rgba(68,106,32,.9) 55%,rgba(40,64,18,.95) 100%)",
        }}
      />
      <div className="animate-glowPulse absolute -right-[90px] -top-[90px] h-[280px] w-[280px] rounded-full bg-white opacity-[0.07]" />
      <div className="animate-glowPulse absolute -bottom-[70px] -left-[60px] h-[190px] w-[190px] rounded-full bg-white opacity-[0.06]" />

      <div className="relative flex items-center gap-2.5">
        <Image
          src="/selorg-logo.png"
          alt="Selorg"
          width={64}
          height={64}
          className="animate-floatY rounded-2xl object-cover shadow-lg"
        />
      </div>

      <div className="relative">
        <div className="font-sans text-[36px] font-extrabold leading-[1.04] tracking-[-1px]">
          {isSignup ? "Join Selorg today." : "Good food, free ride home."}
        </div>
        <p className="mb-6 mt-3.5 max-w-[288px] text-[15px] leading-[1.6] opacity-90">
          {isSignup
            ? "Create your account in under a minute and get 10% off your first order."
            : "Fresh, organic groceries delivered to your door in minutes — with zero delivery fees."}
        </p>
        <div className="flex flex-col gap-[13px]">
          {perks.map(({ Icon, title, sub }) => (
            <div key={title} className="animate-authFieldIn flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-white/[.16]">
                <Icon size={18} />
              </span>
              <span>
                <span className="block text-[13.5px] font-bold">{title}</span>
                <span className="mt-px block text-xs opacity-[.82]">{sub}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="relative flex gap-6 text-[13px] opacity-90">
        {eta ? (
          <div>
            <div className="font-sans text-[22px] font-extrabold">{eta}</div>
            avg delivery
          </div>
        ) : null}
        <div>
          <div className="font-sans text-[22px] font-extrabold">100%</div>
          organic sourced
        </div>
      </div>
    </div>
  );
}

import Image from "next/image";
import { Leaf, ShieldCheck, Truck, Zap } from "lucide-react";

const PERKS = [
  { Icon: Zap, title: "12-minute delivery", sub: "Lightning-fast, always fresh" },
  { Icon: Leaf, title: "100% organic", sub: "Certified & farm-sourced" },
  { Icon: ShieldCheck, title: "Secure & simple", sub: "Safe payments, easy returns" },
];

export function AuthBrandPanel() {
  return (
    <div className="relative hidden min-h-[560px] flex-col justify-between overflow-hidden bg-gradient-to-br from-accent to-accent-dark p-10 text-white md:flex">
      <div className="absolute inset-0 bg-gradient-to-br from-accent/95 via-accent-dark/90 to-[#284012]/95" />
      <div className="animate-glowPulse absolute -right-[90px] -top-[90px] h-[280px] w-[280px] rounded-full bg-white opacity-[0.07]" />
      <div className="animate-glowPulse absolute -bottom-[70px] -left-[60px] h-[190px] w-[190px] rounded-full bg-white opacity-[0.06]" />

      <div className="relative flex items-center gap-2.5">
        <Image
          src="/selorg-logo.png"
          alt="Selorg"
          width={64}
          height={64}
          className="animate-floatY rounded-2xl shadow-lg"
        />
      </div>

      <div className="relative">
        <h1 className="font-sans text-[36px] font-extrabold leading-[1.04] tracking-tight">
          Fresh, organic
          <br />
          groceries — fast.
        </h1>
        <p className="mt-3.5 max-w-[288px] text-[15px] leading-relaxed opacity-90">
          Join Selorg for farm-fresh produce delivered to your door in minutes.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          {PERKS.map(({ Icon, title, sub }) => (
            <div key={title} className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-white/15">
                <Icon size={18} />
              </span>
              <span>
                <span className="block text-[13.5px] font-bold">{title}</span>
                <span className="mt-0.5 block text-xs opacity-80">{sub}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="relative flex gap-6 text-[13px] opacity-90">
        <div>
          <div className="font-sans text-[22px] font-extrabold">12 min</div>
          avg delivery
        </div>
        <div className="flex items-center gap-1.5">
          <Truck size={16} />
          <div>
            <div className="font-sans text-[22px] font-extrabold">100%</div>
            organic sourced
          </div>
        </div>
      </div>
    </div>
  );
}

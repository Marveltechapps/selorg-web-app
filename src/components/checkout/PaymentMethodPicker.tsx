"use client";

import { useEffect } from "react";
import { Banknote, CreditCard, Landmark, Smartphone } from "lucide-react";
import { useAppConfig } from "@/context/AppConfigContext";
import { cn } from "@/lib/cn";
import type { PaymentMethod } from "@/types";

const METHODS: { id: PaymentMethod; label: string; sub: string; Icon: typeof Smartphone }[] = [
  { id: "upi", label: "UPI", sub: "Pay via any UPI app", Icon: Smartphone },
  { id: "card", label: "Credit / Debit Card", sub: "Visa, Mastercard, RuPay", Icon: CreditCard },
  { id: "netbanking", label: "Netbanking", sub: "All major banks", Icon: Landmark },
  { id: "cod", label: "Cash on Delivery", sub: "Pay when it arrives", Icon: Banknote },
];

/** Backend `paymentMethods[].key` → this picker's ids. `wallet` is deliberately
 *  unmapped: the wallet is applied by its own checkout toggle, not chosen here. */
const KEY_TO_METHOD: Record<string, PaymentMethod> = {
  upi: "upi",
  card: "card",
  netbanking: "netbanking",
  cash: "cod",
  cod: "cod",
};

export function PaymentMethodPicker({
  selected,
  onSelect,
}: {
  selected: PaymentMethod;
  onSelect: (method: PaymentMethod) => void;
}) {
  // Only offer what the store has switched on in `/bootstrap` — the hardcoded
  // list advertised Netbanking, which isn't among the configured methods.
  const { paymentMethods, loaded } = useAppConfig();
  const enabled = new Set(
    paymentMethods.filter((m) => m.isActive).flatMap((m) => KEY_TO_METHOD[m.key] ?? []),
  );
  const methods = loaded && enabled.size > 0 ? METHODS.filter((m) => enabled.has(m.id)) : METHODS;

  const fallback = methods[0]?.id;
  const selectedAvailable = methods.some((m) => m.id === selected);
  useEffect(() => {
    if (!selectedAvailable && fallback) onSelect(fallback);
  }, [selectedAvailable, fallback, onSelect]);

  return (
    <div className="flex flex-col gap-2.5">
      {methods.map(({ id, label, sub, Icon }) => (
        <button
          key={id}
          onClick={() => onSelect(id)}
          className={cn(
            "flex items-center gap-3 rounded-[13px] border-[1.5px] px-4 py-3.5 text-left",
            selected === id ? "border-accent bg-accent-tint" : "border-line",
          )}
        >
          <span className="flex w-[26px] shrink-0 justify-center">
            <Icon size={18} className="text-accent-dark" />
          </span>
          <div className="flex-1">
            <div className="text-sm font-extrabold">{label}</div>
            <div className="text-xs text-muted">{sub}</div>
          </div>
          <span
            className={cn(
              "h-5 w-5 shrink-0 rounded-full border-2 border-accent",
              selected === id ? "bg-accent" : "bg-white",
            )}
          />
        </button>
      ))}
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { Banknote, CreditCard, Landmark, Smartphone, Wallet } from "lucide-react";
import { useAppConfig } from "@/context/AppConfigContext";
import { useWallet } from "@/context/WalletContext";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import type { PaymentMethod } from "@/types";
import { brand } from "@/brands";

const METHODS: { id: PaymentMethod; label: string; sub: string; Icon: typeof Smartphone }[] = [
  { id: "upi", label: "UPI", sub: "Pay via any UPI app", Icon: Smartphone },
  { id: "card", label: "Credit / Debit Card", sub: "Visa, Mastercard, RuPay", Icon: CreditCard },
  { id: "netbanking", label: "Netbanking", sub: "All major banks", Icon: Landmark },
  { id: "wallet", label: `${brand.name} Wallet`, sub: "Pay from your wallet balance", Icon: Wallet },
  { id: "cod", label: "Cash on Delivery", sub: "Pay when it arrives", Icon: Banknote },
];

/** Backend `paymentMethods[].key` → this picker's ids. */
const KEY_TO_METHOD: Record<string, PaymentMethod> = {
  upi: "upi",
  card: "card",
  debit: "card",
  debit_card: "card",
  credit: "card",
  credit_card: "card",
  netbanking: "netbanking",
  net_banking: "netbanking",
  wallet: "wallet",
  selorg_wallet: "wallet",
  cash: "cod",
  cod: "cod",
  cash_on_delivery: "cod",
};

function walletSubtitle(balance: number, amountDue: number): string {
  if (amountDue <= 0) return `${formatMoney(balance)} available`;
  if (balance <= 0) return "Balance ₹0 · add money to pay";
  if (balance < amountDue) return `${formatMoney(balance)} available · not enough for this order`;
  return `${formatMoney(balance)} available`;
}

function resolveMethodKey(key: string): PaymentMethod | undefined {
  const normalized = key.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return KEY_TO_METHOD[normalized];
}

export function PaymentMethodPicker({
  selected,
  onSelect,
  amountDue = 0,
}: {
  selected: PaymentMethod;
  onSelect: (method: PaymentMethod) => void;
  /** Amount the wallet must cover (selling price, coupon, and fees, before wallet). */
  amountDue?: number;
}) {
  const { wallet } = useWallet();
  const { paymentMethods } = useAppConfig();

  // Bootstrap sometimes lists only Selorg Wallet. That must not hide UPI, card,
  // netbanking, or cash. A method is dropped only when config marks that key inactive.
  const configured = Array.isArray(paymentMethods) ? paymentMethods : [];
  const turnedOff = new Set(
    configured
      .filter((m) => m.isActive === false)
      .flatMap((m) => {
        const id = resolveMethodKey(m.key);
        return id ? [id] : [];
      }),
  );
  const methods = METHODS.filter((m) => !turnedOff.has(m.id));

  const fallback = methods[0]?.id;
  const selectedAvailable = methods.some((m) => m.id === selected);
  useEffect(() => {
    if (!selectedAvailable && fallback) onSelect(fallback);
  }, [selectedAvailable, fallback, onSelect]);

  return (
    <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Payment method">
      {methods.map(({ id, label, sub, Icon }) => {
        const isSelected = selected === id;
        const detail = id === "wallet" ? walletSubtitle(wallet.balance, amountDue) : sub;
        const lowBalance = id === "wallet" && amountDue > 0 && wallet.balance < amountDue;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onSelect(id)}
            className={cn(
              "flex items-center gap-3 rounded-[13px] border-[1.5px] px-4 py-3.5 text-left transition-colors",
              isSelected ? "border-accent bg-accent-tint" : "border-line hover:border-accent/50",
            )}
          >
            <span className="flex w-[26px] shrink-0 justify-center">
              <Icon size={18} className="text-accent-dark" />
            </span>
            <div className="flex-1">
              <div className="text-sm font-extrabold">{label}</div>
              <div className={cn("text-xs text-muted", lowBalance && "font-semibold text-warn")}>{detail}</div>
            </div>
            <span
              className={cn(
                "h-5 w-5 shrink-0 rounded-full border-2 border-accent",
                isSelected ? "bg-accent" : "bg-white",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

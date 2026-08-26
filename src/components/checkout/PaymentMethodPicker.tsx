import { Banknote, CreditCard, Landmark, Smartphone } from "lucide-react";
import { cn } from "@/lib/cn";
import type { PaymentMethod } from "@/types";

const METHODS: { id: PaymentMethod; label: string; Icon: typeof Smartphone }[] = [
  { id: "upi", label: "UPI", Icon: Smartphone },
  { id: "card", label: "Credit / Debit Card", Icon: CreditCard },
  { id: "netbanking", label: "Netbanking", Icon: Landmark },
  { id: "cod", label: "Cash on Delivery", Icon: Banknote },
];

export function PaymentMethodPicker({
  selected,
  onSelect,
}: {
  selected: PaymentMethod;
  onSelect: (method: PaymentMethod) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {METHODS.map(({ id, label, Icon }) => (
        <button
          key={id}
          onClick={() => onSelect(id)}
          className={cn(
            "flex items-center gap-3 rounded-xl border-[1.5px] p-3.5 text-left",
            selected === id ? "border-accent bg-accent-tint" : "border-line",
          )}
        >
          <Icon size={18} className="text-accent-dark" />
          <span className="text-[13px] font-bold">{label}</span>
          <span
            className={cn(
              "ml-auto h-4 w-4 rounded-full border-2",
              selected === id ? "border-accent bg-accent" : "border-line",
            )}
          />
        </button>
      ))}
    </div>
  );
}

import type { Metadata } from "next";
import { CreditCard, Smartphone } from "lucide-react";

export const metadata: Metadata = { title: "Payment Methods" };

const SAVED_METHODS = [
  { id: "upi1", title: "UPI", sub: "aarav@okhdfcbank", Icon: Smartphone, isDefault: true },
  { id: "card1", title: "HDFC Credit Card", sub: "•••• •••• •••• 4821", Icon: CreditCard, isDefault: false },
];

export default function PaymentsPage() {
  return (
    <div className="max-w-[560px] rounded-2xl border border-line bg-white p-6">
      <h2 className="mb-4 text-lg font-extrabold">Payment methods</h2>
      <div className="flex flex-col gap-3">
        {SAVED_METHODS.map((m) => (
          <div key={m.id} className="flex items-center gap-3.5 rounded-[13px] border border-line p-4">
            <span className="flex w-7 justify-center text-accent-dark">
              <m.Icon size={20} />
            </span>
            <div className="flex-1">
              <div className="text-sm font-extrabold">{m.title}</div>
              <div className="text-xs text-muted">{m.sub}</div>
            </div>
            {m.isDefault ? <span className="text-[11px] font-bold text-accent-dark">Default</span> : null}
          </div>
        ))}
        <button className="rounded-[13px] border-[1.5px] border-dashed border-accent p-3.5 text-[13.5px] font-bold text-accent-dark">
          + Add payment method
        </button>
      </div>
    </div>
  );
}

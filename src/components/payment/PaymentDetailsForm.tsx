import { cn } from "@/lib/cn";
import { BANK_LIST, UPI_APPS } from "@/lib/constants";
import { Input } from "@/components/ui/Input";
import type { PayFormState, PaymentMethod } from "@/types";

export function PaymentDetailsForm({
  method,
  form,
  setField,
}: {
  method: PaymentMethod;
  form: PayFormState;
  setField: (field: keyof PayFormState, value: string) => void;
}) {
  if (method === "upi") {
    return (
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2.5">
          {UPI_APPS.map((app) => (
            <button
              key={app}
              onClick={() => setField("upiApp", form.upiApp === app ? "" : app)}
              className={cn(
                "rounded-xl border-[1.5px] p-3 text-center text-[13px] font-bold",
                form.upiApp === app ? "border-accent bg-accent-tint" : "border-line",
              )}
            >
              {app}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-muted">
          <span className="h-px flex-1 bg-line" /> OR <span className="h-px flex-1 bg-line" />
        </div>
        <Input
          label="UPI ID"
          placeholder="name@okbank"
          value={form.vpa}
          onChange={(e) => setField("vpa", e.target.value)}
        />
      </div>
    );
  }

  if (method === "card") {
    return (
      <div className="flex flex-col gap-3.5">
        <Input
          label="Card number"
          placeholder="1234 5678 9012 3456"
          inputMode="numeric"
          value={form.cardNo}
          onChange={(e) => setField("cardNo", e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Expiry (MM/YY)" placeholder="MM/YY" value={form.exp} onChange={(e) => setField("exp", e.target.value)} />
          <Input label="CVV" placeholder="123" inputMode="numeric" value={form.cvv} onChange={(e) => setField("cvv", e.target.value)} />
        </div>
        <Input
          label="Name on card"
          value={form.cardName}
          onChange={(e) => setField("cardName", e.target.value)}
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2.5">
      {BANK_LIST.map((bank) => (
        <button
          key={bank}
          onClick={() => setField("bank", bank)}
          className={cn(
            "rounded-xl border-[1.5px] p-3 text-center text-[13px] font-bold",
            form.bank === bank ? "border-accent bg-accent-tint" : "border-line",
          )}
        >
          {bank}
        </button>
      ))}
    </div>
  );
}

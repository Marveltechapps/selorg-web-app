import { Input } from "@/components/ui/Input";
import { phoneInputDigits } from "@/lib/validation";
import type { ReceiverInfo } from "@/types";

export function ReceiverForm({
  receiver,
  setField,
  nameError,
  phoneError,
  showIdentity = true,
}: {
  receiver: ReceiverInfo;
  setField: (field: keyof ReceiverInfo, value: string) => void;
  nameError?: string;
  phoneError?: string;
  /** Name and number are collected only when the order is for someone else. */
  showIdentity?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {showIdentity ? (
        <>
          <Input
            label="Receiver name"
            autoComplete="name"
            maxLength={60}
            value={receiver.name}
            error={nameError}
            aria-invalid={Boolean(nameError)}
            onChange={(e) => setField("name", e.target.value)}
          />
          <Input
            label="Receiver number"
            inputMode="numeric"
            autoComplete="tel"
            maxLength={10}
            value={receiver.phone}
            error={phoneError}
            aria-invalid={Boolean(phoneError)}
            onChange={(e) => setField("phone", phoneInputDigits(e.target.value))}
            placeholder="10-digit mobile"
          />
        </>
      ) : null}
      <div className="sm:col-span-2">
        <Input
          label="Delivery note (optional)"
          maxLength={200}
          value={receiver.note}
          onChange={(e) => setField("note", e.target.value)}
          placeholder="e.g. Leave at the door"
        />
      </div>
    </div>
  );
}

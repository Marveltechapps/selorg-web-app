import { cn } from "@/lib/cn";
import { DELIVERY_SLOTS } from "@/lib/constants";
import type { DeliverySlotId } from "@/types";

export function SlotPicker({
  selected,
  onSelect,
}: {
  selected: DeliverySlotId;
  onSelect: (id: DeliverySlotId) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
      {DELIVERY_SLOTS.map((slot) => (
        <button
          key={slot.id}
          onClick={() => onSelect(slot.id)}
          className={cn(
            "rounded-xl border-[1.5px] p-3.5 text-left",
            selected === slot.id ? "border-accent bg-accent-tint" : "border-line",
          )}
        >
          <div className="text-[13px] font-extrabold">{slot.title}</div>
          <div className="text-xs text-muted">{slot.sub}</div>
        </button>
      ))}
    </div>
  );
}

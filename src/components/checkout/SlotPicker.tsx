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
    <div className="flex flex-wrap gap-2.5">
      {DELIVERY_SLOTS.map((slot) => (
        <button
          key={slot.id}
          onClick={() => onSelect(slot.id)}
          className={cn(
            "min-w-[140px] flex-1 rounded-xl border-[1.5px] px-4 py-3 text-left sm:flex-none",
            selected === slot.id ? "border-accent bg-accent-tint" : "border-line",
          )}
        >
          <div
            className={cn(
              "text-[13.5px] font-extrabold",
              selected === slot.id ? "text-accent-dark" : "text-ink",
            )}
          >
            {slot.title}
          </div>
          <div className="mt-0.5 text-[11.5px] text-muted">{slot.sub}</div>
        </button>
      ))}
    </div>
  );
}

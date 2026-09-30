"use client";

import { useEffect, useMemo, useState } from "react";
import { useDelivery } from "@/context/DeliveryContext";
import { useCart } from "@/context/CartContext";
import { useAddresses } from "@/context/AddressContext";
import { deliveryService } from "@/services/deliveryService";
import { cn } from "@/lib/cn";
import type { DeliverySlotId, DeliverySlotOption } from "@/types";

type DeliveryChoice = "instant" | "schedule";

export function SlotPicker({
  selected,
  onSelect,
}: {
  selected: DeliverySlotId;
  onSelect: (id: DeliverySlotId) => void;
}) {
  const { promiseText, estimatedMinutes, loading: etaLoading, store } = useDelivery();
  const { lines } = useCart();
  const { addresses, selectedAddr } = useAddresses();
  const address = addresses.find((a) => a.id === selectedAddr);
  const [scheduledOptions, setScheduledOptions] = useState<DeliverySlotOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [choice, setChoice] = useState<DeliveryChoice>(
    selected && selected !== "now" ? "schedule" : "instant",
  );

  const cartItemCount = lines.reduce((n, l) => n + l.qty, 0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    deliveryService
      .listSlots({
        storeId: store?.id || undefined,
        latitude: address?.latitude ?? undefined,
        longitude: address?.longitude ?? undefined,
        cartItemCount: Math.max(1, cartItemCount),
      })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res.options)
          ? res.options.filter((o) => o.mode === "scheduled" && o.available !== false)
          : [];
        setScheduledOptions(list);
      })
      .catch(() => {
        if (!cancelled) setScheduledOptions([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [store?.id, address?.latitude, address?.longitude, cartItemCount]);

  // Keep mode in sync when parent slot changes (e.g. checkout reset).
  useEffect(() => {
    if (selected === "now") setChoice("instant");
    else if (selected) setChoice("schedule");
  }, [selected]);

  // When schedule is open and current selection isn't a valid window, pick the first one.
  useEffect(() => {
    if (choice !== "schedule" || loading || scheduledOptions.length === 0) return;
    const first = scheduledOptions[0];
    if (first && !scheduledOptions.some((o) => o.id === selected)) {
      onSelect(first.id);
    }
  }, [choice, loading, scheduledOptions, selected, onSelect]);

  const instantSub = useMemo(() => {
    if (etaLoading) return "Calculating…";
    if (promiseText) {
      const m = promiseText.match(/(\d+)\s*[-–]\s*(\d+)/);
      if (m) return `Delivered in ${m[1]} to ${m[2]} mins`;
      return `Delivered in ${promiseText}`;
    }
    if (estimatedMinutes) return `Delivered in about ${estimatedMinutes} mins`;
    return "Delivered in 30 to 40 mins";
  }, [etaLoading, promiseText, estimatedMinutes]);

  const selectInstant = () => {
    setChoice("instant");
    onSelect("now");
  };

  const selectSchedule = () => {
    setChoice("schedule");
    const first = scheduledOptions[0];
    if (first) {
      const keep = scheduledOptions.some((o) => o.id === selected);
      onSelect(keep ? selected : first.id);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={selectInstant}
          className={cn(
            "rounded-xl border-[1.5px] px-4 py-3 text-left transition",
            choice === "instant"
              ? "border-accent bg-accent-tint"
              : "border-line hover:border-accent/50",
          )}
        >
          <div
            className={cn(
              "text-[13.5px] font-extrabold",
              choice === "instant" ? "text-accent-dark" : "text-ink",
            )}
          >
            Instant delivery
          </div>
          <div className="mt-0.5 text-[11.5px] text-muted">{instantSub}</div>
        </button>

        <button
          type="button"
          onClick={selectSchedule}
          className={cn(
            "rounded-xl border-[1.5px] px-4 py-3 text-left transition",
            choice === "schedule"
              ? "border-accent bg-accent-tint"
              : "border-line hover:border-accent/50",
          )}
        >
          <div
            className={cn(
              "text-[13.5px] font-extrabold",
              choice === "schedule" ? "text-accent-dark" : "text-ink",
            )}
          >
            Schedule delivery
          </div>
          <div className="mt-0.5 text-[11.5px] text-muted">Pick a time window</div>
        </button>
      </div>

      {choice === "schedule" ? (
        <div className="flex flex-col gap-2">
          <p className="text-[12px] font-semibold text-ink">Book a slot</p>
          <div className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1 scrollbar-none">
            {scheduledOptions.map((opt) => {
              const isSelected = selected === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelect(opt.id)}
                  className={cn(
                    "min-w-[148px] shrink-0 rounded-xl border-[1.5px] px-4 py-3 text-left transition",
                    isSelected
                      ? "border-accent bg-accent-tint"
                      : "border-line hover:border-accent/50",
                  )}
                >
                  <div
                    className={cn(
                      "text-[13.5px] font-extrabold",
                      isSelected ? "text-accent-dark" : "text-ink",
                    )}
                  >
                    {opt.title}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-muted">{opt.sub}</div>
                </button>
              );
            })}
          </div>
          {loading ? (
            <p className="text-[11.5px] text-muted">Loading delivery slots…</p>
          ) : scheduledOptions.length === 0 ? (
            <p className="text-[11.5px] text-muted">
              No scheduled slots available right now. Please try Instant delivery or check back later.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

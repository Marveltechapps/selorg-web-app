"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock, MapPin, Store, Timer, Truck, Zap } from "lucide-react";
import { useDelivery } from "@/context/DeliveryContext";
import { useCheckout } from "@/context/CheckoutContext";
import { useAddresses } from "@/context/AddressContext";
import { deliveryService } from "@/services/deliveryService";
import { formatMoney } from "@/lib/money";
import type { DeliverySlotOption } from "@/types";

/** Default instant promise when live estimate isn't ready yet (no address / still loading). */
const DEFAULT_INSTANT_RANGE: [number, number] = [30, 40];

function formatClock(d: Date): string {
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

function formatDay(d: Date): string {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (d.toDateString() === now.toDateString()) return "Today";
  if (d.toDateString() === tomorrow.toDateString()) return "Tomorrow";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function storeAreaLabel(store: { name: string; areaName?: string | null }): string {
  const area = store.areaName?.trim();
  return area ? `${store.name} · ${area}` : store.name;
}

function parsePromiseRange(promiseText?: string | null): [number, number] | null {
  const m = promiseText?.match(/(\d+)\s*[-–]\s*(\d+)/);
  const loText = m?.[1];
  const hiText = m?.[2];
  if (!loText || !hiText) return null;
  const lo = parseInt(loText, 10);
  const hi = parseInt(hiText, 10);
  return lo > 0 && hi >= lo ? [lo, hi] : null;
}

/**
 * Expected-delivery banner for checkout — resolves the chosen slot (instant ETA
 * or scheduled window) into a clock time plus distance/fee/store/address detail.
 */
export function DeliveryEtaCard() {
  const { promiseText, estimatedMinutes, estimate, deliveryFee, freeDeliveryApplied, store, loading } =
    useDelivery();
  const { slot } = useCheckout();
  const { addresses, selectedAddr } = useAddresses();
  const address = addresses.find((a) => a.id === selectedAddr);
  const [scheduled, setScheduled] = useState<DeliverySlotOption | null>(null);

  const isInstant = !slot || slot === "now";

  // Resolve the chosen scheduled window (title + start/end) for display.
  useEffect(() => {
    if (isInstant) {
      setScheduled(null);
      return;
    }
    let cancelled = false;
    deliveryService
      .listSlots({
        storeId: store?.id || undefined,
        latitude: address?.latitude ?? undefined,
        longitude: address?.longitude ?? undefined,
      })
      .then((res) => {
        if (cancelled) return;
        setScheduled((res.options || []).find((o) => o.id === slot) ?? null);
      })
      .catch(() => {
        if (!cancelled) setScheduled(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isInstant, slot, store?.id, address?.latitude, address?.longitude]);

  // Live range from API, else midpoint ± buffer, else the 30–40 default.
  const promiseRange = useMemo<[number, number]>(() => {
    const fromApi = parsePromiseRange(promiseText);
    if (fromApi) return fromApi;
    if (estimatedMinutes != null && estimatedMinutes > 0) {
      const lo = Math.max(8, estimatedMinutes - 5);
      const hi = estimatedMinutes + 5;
      return [lo, hi];
    }
    return DEFAULT_INSTANT_RANGE;
  }, [promiseText, estimatedMinutes]);

  const instantRange = useMemo(() => {
    if (!isInstant) return null;
    const start = new Date(Date.now() + promiseRange[0] * 60_000);
    const end = new Date(Date.now() + promiseRange[1] * 60_000);
    const startDay = formatDay(start);
    const endDay = formatDay(end);
    return startDay === endDay
      ? `${startDay}, ${formatClock(start)} – ${formatClock(end)}`
      : `${startDay}, ${formatClock(start)} – ${endDay}, ${formatClock(end)}`;
  }, [isInstant, promiseRange]);

  const scheduledWindow = useMemo(() => {
    if (!scheduled?.windowStart || !scheduled.windowEnd) return null;
    const start = new Date(scheduled.windowStart);
    const end = new Date(scheduled.windowEnd);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
    return `${formatDay(start)}, ${formatClock(start)} – ${formatClock(end)}`;
  }, [scheduled]);

  const mainLine = isInstant
    ? `Delivered in ${promiseRange[0]} to ${promiseRange[1]} mins`
    : (scheduledWindow ?? scheduled?.title ?? "Scheduled window");

  const subLine = isInstant
    ? [instantRange, loading && !promiseText ? "Updating…" : "Instant delivery"].filter(Boolean).join(" · ")
    : [scheduled?.title, scheduled?.sub].filter(Boolean).join(" · ") || "Scheduled delivery";

  const distanceKm = estimate?.breakdown?.distanceKm ?? store?.distanceKm;

  return (
    <section className="rounded-app border-[1.5px] border-accent bg-accent-tint p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-white text-accent-dark">
          {isInstant ? <Zap size={18} /> : <Clock size={18} />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.4px] text-accent-dark">
            <Timer size={12} />
            Expected delivery
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 truncate text-[15px] font-extrabold text-ink">
            {isInstant ? <Zap size={15} className="shrink-0 text-accent-dark" /> : null}
            <span className="truncate">{mainLine}</span>
          </div>
          <div className="truncate text-[11.5px] font-semibold text-muted">{subLine}</div>
        </div>
      </div>
      <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-accent/20 pt-3 text-[11.5px] font-semibold text-muted">
        {isInstant ? (
          <span className="flex items-center gap-1">
            <Timer size={12} /> {promiseRange[0]}–{promiseRange[1]} mins
          </span>
        ) : null}
        {distanceKm != null ? (
          <span className="flex items-center gap-1">
            <Truck size={12} /> {distanceKm.toFixed(1)} km away
          </span>
        ) : null}
        <span className="flex items-center gap-1">
          <Truck size={12} />
          {freeDeliveryApplied || deliveryFee === 0 ? "FREE delivery" : `${formatMoney(deliveryFee)} delivery`}
        </span>
        {store?.name ? (
          <span className="flex items-center gap-1">
            <Store size={12} /> {storeAreaLabel(store)}
          </span>
        ) : null}
        {address ? (
          <span className="flex min-w-0 items-center gap-1">
            <MapPin size={12} className="shrink-0" />
            <span className="truncate">
              Deliver to {address.type} · {address.city} {address.pincode}
            </span>
          </span>
        ) : null}
      </div>
    </section>
  );
}

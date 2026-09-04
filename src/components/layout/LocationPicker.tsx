"use client";

import { useRef } from "react";
import { ChevronDown, Loader2, MapPin, Search, X } from "lucide-react";
import { useAddresses } from "@/context/AddressContext";
import { useDelivery } from "@/context/DeliveryContext";
import { useUI } from "@/context/UIContext";
import { useMounted } from "@/hooks/useMounted";
import { useOnClickOutside } from "@/hooks/useOnClickOutside";
import { cn } from "@/lib/cn";

export function LocationPicker({ compact = false }: { compact?: boolean }) {
  const {
    addresses,
    selectedAddr,
    selectAddr,
    locOpen,
    setLocOpen,
    locQuery,
    setLocQuery,
    locDetecting,
    detectLocation,
  } = useAddresses();
  const { openModal } = useUI();
  const { promiseText, loading: deliveryLoading } = useDelivery();
  const mounted = useMounted();
  // Keep SSR + first client paint identical ("soon" / "Set your location");
  // swap in live ETA/address only after mount.
  const etaLabel = !mounted ? "soon" : deliveryLoading ? "…" : (promiseText ?? "soon");
  const ref = useRef<HTMLDivElement>(null);
  useOnClickOutside(ref, () => setLocOpen(false));

  const current = mounted ? addresses.find((a) => a.id === selectedAddr) : undefined;
  const filtered = addresses.filter((a) =>
    `${a.type} ${a.line} ${a.area}`.toLowerCase().includes(locQuery.toLowerCase()),
  );

  const currentLabel = current
    ? current.area
        .split(",")
        .slice(0, 2)
        .map((part) => part.trim().replace(/\s*\d{6}$/, ""))
        .filter(Boolean)
        .join(", ")
    : "Set your location";

  return (
    <div ref={ref} className="relative">
      {compact ? (
        <button
          onClick={() => setLocOpen(!locOpen)}
          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-accent-tint px-3 py-1.5 text-xs font-bold text-accent-dark"
        >
          <MapPin size={14} />
          {currentLabel}
        </button>
      ) : (
        <button
          onClick={() => setLocOpen(!locOpen)}
          className="flex max-w-[220px] items-center gap-1.5 rounded-[10px] px-2 py-1.5 text-left hover:bg-accent-tint"
        >
          <MapPin size={17} className="shrink-0 text-accent-dark" />
          <span className="flex min-w-0 flex-col items-start">
            <span className="text-[11px] font-semibold text-muted">
              Delivery in <b className="text-accent-dark">{etaLabel}</b>
            </span>
            <span className="flex max-w-[200px] items-center gap-1.5 text-[13.5px] font-bold">
              <span className="min-w-0 truncate">{currentLabel}</span>
              <ChevronDown size={12} className="shrink-0 text-muted" />
            </span>
          </span>
        </button>
      )}

      {locOpen ? (
        <div
          className={cn(
            "z-[60] w-[352px] max-w-[calc(100vw-30px)] overflow-hidden rounded-app border border-line bg-white",
            "shadow-[0_22px_50px_-18px_rgba(30,40,20,.42)]",
            // The compact trigger lives inside the header's horizontally scrolling
            // chip row, which would clip an absolutely positioned panel — pin it to
            // the viewport instead.
            compact
              ? "fixed left-1/2 top-[130px] -translate-x-1/2"
              : "absolute left-0 top-[calc(100%+8px)]",
          )}
        >
          <div className="border-b border-line px-4 pb-3 pt-[15px]">
            <div className="flex items-center justify-between">
              <div className="text-[14.5px] font-extrabold">Delivery location</div>
              <button
                onClick={() => setLocOpen(false)}
                aria-label="Close location panel"
                className="text-muted"
              >
                <X size={18} />
              </button>
            </div>

            <div className="relative mt-[11px]">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                value={locQuery}
                onChange={(e) => setLocQuery(e.target.value)}
                placeholder="Search saved addresses"
                className="h-10 w-full rounded-[10px] border-[1.5px] border-line bg-white pl-9 pr-3 text-[13px] font-medium outline-none focus:border-accent"
              />
            </div>

            {locDetecting ? (
              <div className="mt-[11px] flex items-center gap-2.5 text-[13px] font-bold text-muted">
                <Loader2 size={15} className="animate-spin-slow" />
                Detecting your location…
              </div>
            ) : (
              <button
                onClick={() => void detectLocation()}
                className="mt-[11px] flex items-center gap-2 text-[13px] font-bold text-accent-dark"
              >
                <MapPin size={15} className="text-muted" /> Use my current location
              </button>
            )}
          </div>

          <div className="max-h-[262px] overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <div className="px-3 py-5 text-center text-[13px] text-muted">
                No saved address matches that search.
              </div>
            ) : (
              filtered.map((a) => {
                const selected = a.id === selectedAddr;
                return (
                  <button
                    key={a.id}
                    onClick={() => {
                      selectAddr(a.id);
                      setLocOpen(false);
                    }}
                    className={cn(
                      "mb-2 flex w-full items-start gap-2.5 rounded-xl border-[1.5px] px-[13px] py-[11px] text-left last:mb-0",
                      selected ? "border-accent bg-accent-tint" : "border-line bg-white",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-accent text-[11px] font-extrabold",
                        selected ? "bg-accent text-white" : "bg-white text-accent-dark",
                      )}
                    >
                      {selected ? "✓" : ""}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-[7px]">
                        <b
                          className={cn(
                            "text-[13px]",
                            selected ? "text-accent-dark" : "text-ink",
                          )}
                        >
                          {a.type}
                        </b>
                        {a.def ? (
                          <span className="rounded-[20px] border border-[#dbe6cb] bg-white px-[7px] py-px text-[10px] font-extrabold text-accent-dark">
                            DEFAULT
                          </span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block text-xs leading-[1.5] text-muted">
                        {a.line}, {a.area}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t border-line px-4 py-3">
            <button
              onClick={() => {
                setLocOpen(false);
                openModal({ type: "address" });
              }}
              className="h-11 w-full rounded-xl bg-accent text-[13.5px] font-extrabold text-white"
            >
              + Add a new address
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

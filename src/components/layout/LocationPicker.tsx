"use client";

import { useRef } from "react";
import { ChevronDown, Loader2, MapPin, Search, X } from "lucide-react";
import { useAddresses } from "@/context/AddressContext";
import { useOnClickOutside } from "@/hooks/useOnClickOutside";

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
  const ref = useRef<HTMLDivElement>(null);
  useOnClickOutside(ref, () => setLocOpen(false));

  const current = addresses.find((a) => a.id === selectedAddr);
  const filtered = addresses.filter((a) =>
    `${a.line} ${a.area}`.toLowerCase().includes(locQuery.toLowerCase()),
  );

  if (compact) {
    return (
      <div ref={ref} className="relative">
        <button
          onClick={() => setLocOpen(!locOpen)}
          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-accent-tint px-3 py-1.5 text-xs font-bold text-accent-dark"
        >
          <MapPin size={14} />
          {current ? `${current.type} · ${current.area}` : "Select location"}
        </button>
        {locOpen ? <LocationPanel /> : null}
      </div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setLocOpen(!locOpen)}
        className="flex max-w-[220px] items-center gap-1.5 rounded-xl px-2 py-1.5 text-left hover:bg-accent-tint"
      >
        <MapPin size={18} className="shrink-0 text-accent-dark" />
        <span className="flex min-w-0 flex-col items-start">
          <span className="text-[11px] font-semibold text-muted">
            Delivery in <b className="text-accent-dark">12 min</b>
          </span>
          <span className="flex max-w-[200px] items-center gap-1 truncate text-[13.5px] font-bold">
            <span className="min-w-0 truncate">
              {current ? `${current.type} · ${current.area}` : "Select location"}
            </span>
            <ChevronDown size={14} className="shrink-0" />
          </span>
        </span>
      </button>

      {locOpen ? <LocationPanel /> : null}
    </div>
  );

  function LocationPanel() {
    return (
        <div className="absolute left-0 top-[calc(100%+8px)] z-30 w-[320px] rounded-2xl border border-line bg-white p-3 shadow-2xl">
          <div className="flex items-center justify-between pb-2">
            <span className="text-sm font-extrabold">Select delivery location</span>
            <button onClick={() => setLocOpen(false)} className="text-muted">
              <X size={16} />
            </button>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-line px-3 py-2">
            <Search size={16} className="text-muted" />
            <input
              value={locQuery}
              onChange={(e) => setLocQuery(e.target.value)}
              placeholder="Search a saved address"
              className="w-full text-sm outline-none"
            />
          </div>

          {locDetecting ? (
            <div className="mt-3 flex items-center gap-2 text-[13px] font-bold text-muted">
              <Loader2 size={15} className="animate-spin-slow" />
              Detecting your location…
            </div>
          ) : (
            <button
              onClick={() => void detectLocation()}
              className="mt-3 flex items-center gap-2 text-[13px] font-bold text-accent-dark"
            >
              <MapPin size={15} /> Use my current location
            </button>
          )}

          <div className="mt-3 flex max-h-56 flex-col gap-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-2 py-5 text-center text-[13px] text-muted">
                No saved address matches that search.
              </div>
            ) : (
              filtered.map((a) => (
                <button
                  key={a.id}
                  onClick={() => {
                    selectAddr(a.id);
                    setLocOpen(false);
                  }}
                  className="flex flex-col items-start rounded-xl px-3 py-2.5 text-left hover:bg-accent-tint"
                >
                  <span className="text-[13px] font-extrabold">{a.type}</span>
                  <span className="text-xs text-muted">{a.line}, {a.area}</span>
                </button>
              ))
            )}
          </div>
        </div>
    );
  }
}

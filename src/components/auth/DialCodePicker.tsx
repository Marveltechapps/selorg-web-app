"use client";

import { useRef } from "react";
import { ChevronDown } from "lucide-react";
import { DIAL_CODES } from "@/lib/constants";
import { useOnClickOutside } from "@/hooks/useOnClickOutside";

export function DialCodePicker({
  dialCode,
  dialOpen,
  setDialOpen,
  setDialCode,
}: {
  dialCode: string;
  dialOpen: boolean;
  setDialOpen: (open: boolean) => void;
  setDialCode: (code: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useOnClickOutside(ref, () => setDialOpen(false));
  const current = DIAL_CODES.find((d) => d.d === dialCode) ?? DIAL_CODES[0]!;

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setDialOpen(!dialOpen)}
        className="flex h-full items-center gap-[7px] py-0 pl-3.5 pr-3 text-[15px] font-bold"
      >
        <span>{current.flag}</span>
        <span>{current.d}</span>
        <ChevronDown size={14} />
      </button>
      {dialOpen ? (
        <div className="absolute top-[calc(100%+6px)] left-0 z-20 max-h-[242px] w-[260px] overflow-y-auto rounded-[13px] border border-line bg-white p-1.5 shadow-2xl">
          {DIAL_CODES.map((d) => (
            <button
              key={d.iso}
              type="button"
              onClick={() => {
                setDialCode(d.d);
                setDialOpen(false);
              }}
              className="flex w-full items-center justify-between gap-2.5 rounded-[9px] px-3 py-2.5 text-left text-[13.5px] font-semibold hover:bg-accent-tint"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span>{d.flag}</span>
                <span className="truncate">{d.c}</span>
              </span>
              <b className="shrink-0 text-[13px]">{d.d}</b>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

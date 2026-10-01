"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Pixels per second; slow enough to read each banner as it passes. */
const SPEED_PX_PER_SEC = 28;

/**
 * Horizontal banner row that drifts slowly and loops forever (CSS marquee). Children render
 * twice so the wrap-around is seamless; the copy is inert so screen readers and Tab only see one set.
 */
export function AutoScrollRow({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const setRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const set = setRef.current;
    const track = trackRef.current;
    if (!set || !track) return;
    const apply = () => {
      const seconds = Math.max(set.offsetWidth / SPEED_PX_PER_SEC, 1);
      track.style.setProperty("--marquee-duration", `${seconds}s`);
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(set);
    return () => ro.disconnect();
  }, []);

  const setClass = cn("flex shrink-0 gap-3 pr-3 min-[900px]:gap-4 min-[900px]:pr-4", className);

  return (
    <section aria-label={label} className="marquee-row w-full overflow-hidden pb-1">
      <div ref={trackRef} className="marquee-track flex w-max">
        <div ref={setRef} className={setClass}>
          {children}
        </div>
        <div className={setClass} aria-hidden inert>
          {children}
        </div>
      </div>
    </section>
  );
}

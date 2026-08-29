"use client";

import Link from "next/link";
import { useBannerRotation } from "@/hooks/useBannerRotation";
import { BANNERS } from "@/lib/data/catalog";
import { cn } from "@/lib/cn";

export function HeroBanner() {
  const [index, setIndex] = useBannerRotation(BANNERS.length);
  const banner = BANNERS[index]!;

  return (
    <div
      className="relative flex min-h-[220px] flex-col justify-center overflow-hidden rounded-2xl p-8 text-white sm:min-h-[280px] sm:p-12"
      style={{ background: banner.bg }}
    >
      <span className="text-xs font-extrabold tracking-widest opacity-90">{banner.title}</span>
      <h2 className="mt-2 font-sans text-3xl font-extrabold sm:text-[42px]">{banner.big}</h2>
      <p className="mt-2 text-sm opacity-90 sm:text-base">{banner.sub}</p>
      <Link
        href={`/category/${banner.cat}`}
        className="mt-5 inline-flex w-fit rounded-xl bg-white px-5 py-2.5 text-sm font-extrabold text-ink"
      >
        Shop now
      </Link>

      <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-1.5">
        {BANNERS.map((_, i) => (
          <button
            key={i}
            onClick={() => setIndex(i)}
            aria-label={`Go to banner ${i + 1}`}
            className={cn(
              "h-1.5 rounded-full bg-white transition-all",
              i === index ? "w-6 opacity-100" : "w-1.5 opacity-50",
            )}
          />
        ))}
      </div>
    </div>
  );
}

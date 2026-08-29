import Link from "next/link";
import { BANNERS } from "@/lib/data/catalog";

/**
 * Three large colorful promo cards (reference: home `banners` g3 grid).
 * Not to be confused with PromoStrip (small 3-icon inline row).
 */
export function CategoryBanners() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {BANNERS.map((b) => (
        <Link
          key={b.cat}
          href={`/category/${b.cat}`}
          className="relative flex min-h-[150px] flex-col justify-center overflow-hidden rounded-2xl p-[26px] text-white"
          style={{ background: b.bg }}
        >
          <span className="text-[11px] font-extrabold tracking-[1.5px] opacity-85">{b.title}</span>
          <div className="mt-1.5 font-sans text-[30px] font-extrabold leading-none tracking-tight">{b.big}</div>
          <div className="mt-0.5 text-[13.5px] opacity-90">{b.sub}</div>
          <span className="mt-3.5 w-fit rounded-full bg-white/20 px-[15px] py-[7px] text-xs font-bold">
            Shop now →
          </span>
        </Link>
      ))}
    </div>
  );
}

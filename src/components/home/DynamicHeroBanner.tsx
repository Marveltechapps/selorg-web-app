"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useBannerRotation } from "@/hooks/useBannerRotation";
import { cn } from "@/lib/cn";
import type { HomeBanner } from "@/services/homeService";

function bannerHref(b: HomeBanner): string {
  if (b.link) return b.link;
  if (b.redirectType === "category" && b.redirectValue) return `/category/${b.redirectValue}`;
  if (b.redirectType === "product" && b.redirectValue) return `/product/${b.redirectValue}`;
  return "/offers";
}

/** Rotating hero for a `sections[key]` entry whose banners are `presentationMode: "carousel"`.
 *  Geometry, scrim and typography follow the prototype hero (1000/300, 90° dark scrim,
 *  left-aligned kicker/headline/sub + white pill, centred dots). */
export function DynamicHeroBanner({ banners }: { banners: HomeBanner[] }) {
  const [index, setIndex] = useBannerRotation(banners.length);
  const router = useRouter();
  const banner = banners[index];
  if (!banner) return null;

  return (
    <section>
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[20px] bg-accent-tint xs:aspect-[21/9] pdp:aspect-[1000/300]">
        {banners.map((b, i) => (
          <div
            key={b._id}
            onClick={() => router.push(bannerHref(b))}
            className={cn(
              "absolute inset-0 cursor-pointer",
              i === index ? "block" : "hidden",
            )}
          >
            {b.imageUrl ? (
              <Image
                src={b.imageUrl}
                alt={b.title || ""}
                fill
                sizes="(max-width: 1024px) 100vw, 1100px"
                className="object-cover"
                priority={i === 0}
              />
            ) : (
              <div className="absolute inset-0 bg-accent" />
            )}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg,rgba(20,34,10,.86) 0%,rgba(20,34,10,.62) 42%,rgba(20,34,10,.1) 78%)",
              }}
            />
            <div className="absolute inset-0 flex max-w-[640px] flex-col justify-center px-[clamp(18px,5%,64px)] pb-8 text-white pdp:pb-0">
              {b.kicker ? (
                <span className="text-[11px] font-extrabold tracking-[2px] opacity-90 pdp:text-xs">
                  {b.kicker}
                </span>
              ) : null}
              {b.title ? (
                <div className="mb-1.5 mt-2 font-sans text-[clamp(20px,5.2vw,46px)] font-extrabold leading-[1.02] tracking-[-1.4px]">
                  {b.title}
                </div>
              ) : null}
              {b.subtitle ? (
                <div className="text-[clamp(12px,1.5vw,16px)] opacity-95">{b.subtitle}</div>
              ) : null}
              <span className="mt-3 w-fit self-start rounded-3xl bg-white px-4 py-2 text-[13px] font-extrabold text-accent-dark pdp:mt-[18px] pdp:px-[22px] pdp:py-2.5 pdp:text-sm">
                Shop now →
              </span>
            </div>
          </div>
        ))}

        {banners.length > 1 ? (
          <div className="absolute bottom-3 left-1/2 z-[3] flex -translate-x-1/2 gap-[7px]">
            {banners.map((b, i) => (
              <button
                key={b._id}
                onClick={() => setIndex(i)}
                aria-label={`Go to banner ${i + 1}`}
                className={cn(
                  "h-[9px] w-[9px] rounded-full shadow-[0_1px_3px_rgba(0,0,0,.3)] transition-colors",
                  i === index ? "bg-white" : "bg-white/50",
                )}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

import Image from "next/image";
import Link from "next/link";
import { Zap } from "lucide-react";
import { ProductGrid } from "@/components/product/ProductGrid";
import { categoryHref } from "@/lib/categories";
import { DynamicHeroBanner } from "./DynamicHeroBanner";
import { SectionCountdown } from "./SectionCountdown";
import type { Product } from "@/types";
import type { HomeBanner, HomeCategory, HomeLifestyleItem } from "@/services/homeService";

/** One resolved home section, assembled server-side in page.tsx from the
 *  /customer/home payload + per-key /sections/:key/products fetches. */
export type ResolvedHomeSection =
  | { key: string; label: string; kind: "categories"; items: HomeCategory[] }
  | { key: string; label: string; kind: "banners"; items: HomeBanner[] }
  | { key: string; label: string; kind: "lifestyle"; items: HomeLifestyleItem[] }
  | { key: string; label: string; kind: "products"; items: Product[]; error?: boolean };

function bannerHref(b: HomeBanner): string {
  if (b.link) return b.link;
  if (b.redirectType === "category" && b.redirectValue) return `/category/${b.redirectValue}`;
  if (b.redirectType === "product" && b.redirectValue) return `/product/${b.redirectValue}`;
  return "/offers";
}

function lifestyleHref(item: HomeLifestyleItem): string {
  if (item.link) return item.link;
  if (item.redirectType === "category" && item.redirectValue) return `/category/${item.redirectValue}`;
  return "/";
}

/** The prototype's promo trio paints each card in a flat brand gradient rather than a photo.
 *  Real CMS banners usually carry an image, so the gradient is the fallback for the ones that
 *  don't — cycled by position so a row of three reads green / amber / slate like the design. */
const BANNER_GRADIENTS = [
  "linear-gradient(120deg,#5E8C3A,#446a20)",
  "linear-gradient(120deg,#c98a3a,#9c6420)",
  "linear-gradient(120deg,#5f7d8c,#3a5560)",
];

/** The design's full-bleed hero maps to the backend's `hero` banner slot. A slot can mix
 *  `single` and `carousel` presentation modes across its banners, so the slot — not the first
 *  banner's mode — decides; any explicit "carousel" banner also forces the hero treatment. */
export function isHeroSection(section: ResolvedHomeSection): boolean {
  return (
    section.kind === "banners" &&
    section.items.some((b) => b.slot === "hero" || b.presentationMode === "carousel")
  );
}

/** The prototype pairs a live countdown with its "Flash Deals" heading. The backend has no
 *  deal-expiry field, so the badge is only shown for sections an admin actually named as a
 *  time-limited deal — never bolted onto an arbitrary carousel. */
function isTimeLimitedSection(section: ResolvedHomeSection): boolean {
  return /flash|deal|limited|today/i.test(`${section.key} ${section.label}`);
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-2.5 font-sans text-2xl font-extrabold tracking-[-0.6px]">
      {children}
    </h2>
  );
}

export function DynamicHomeSection({ section }: { section: ResolvedHomeSection }) {
  if (section.kind === "products") {
    const timeLimited = isTimeLimitedSection(section);
    return (
      <section>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <SectionHeading>
            {timeLimited ? <Zap size={22} className="shrink-0 fill-warn text-warn" /> : null}
            {section.label}
          </SectionHeading>
          {timeLimited ? <SectionCountdown /> : null}
        </div>
        {section.error ? (
          <p className="rounded-2xl border border-line bg-white px-4 py-6 text-center text-sm text-muted">
            Couldn&apos;t load products for this section. Please refresh and try again.
          </p>
        ) : section.items.length === 0 ? (
          <p className="rounded-2xl border border-line bg-white px-4 py-6 text-center text-sm text-muted">
            No products in this collection right now.
          </p>
        ) : (
          <ProductGrid products={section.items} />
        )}
      </section>
    );
  }

  if (section.items.length === 0) return null;

  if (section.kind === "categories") {
    return (
      <section>
        <div className="mb-4">
          <SectionHeading>{section.label}</SectionHeading>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3.5 sm:grid-cols-[repeat(auto-fill,minmax(148px,1fr))]">
          {section.items.map((c) => (
            <Link
              key={c._id}
              href={categoryHref({ id: c._id, slug: c.slug })}
              prefetch={false}
              className="flex flex-col items-center gap-2.5 rounded-app border border-line bg-white p-3.5 text-center transition-colors hover:border-accent"
            >
              <span className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-accent-tint text-2xl">
                {c.imageUrl || c.cardImageUrl ? (
                  <Image src={(c.imageUrl || c.cardImageUrl)!} alt="" fill sizes="64px" className="object-cover" />
                ) : (
                  c.emoji || null
                )}
              </span>
              <span className="text-[12.5px] font-bold leading-tight">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>
    );
  }

  if (section.kind === "banners") {
    if (isHeroSection(section)) {
      return <DynamicHeroBanner banners={section.items} />;
    }
    // These banners come through with `aspectRatio: "auto"` and `contentFit: "fill"`, i.e.
    // the admin uploaded artwork that already carries its own headline and wants it shown
    // whole. Cropping it to a 150px box under a dark scrim hid most of it, so an image
    // banner now renders at its own intrinsic ratio and the card height follows the image.
    // Tracks are wider than the product grid's because this artwork is 2.4:1 to 3.4:1 —
    // at a third of the row it would collapse to a ~70px sliver.
    return (
      <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-4">
        {section.items.map((b, i) => (
          <Link
            key={b._id}
            href={bannerHref(b)}
            prefetch={false}
            className="relative flex flex-col justify-center self-start overflow-hidden rounded-[20px] text-white"
            style={
              b.imageUrl
                ? undefined
                : { background: BANNER_GRADIENTS[i % BANNER_GRADIENTS.length] }
            }
          >
            {b.imageUrl ? (
              <Image
                src={b.imageUrl}
                alt={b.title || ""}
                // Reservation hint only — `h-auto` means the rendered height follows the
                // image's real ratio once decoded. Passing 0/0 collapses the box to zero
                // height, and a zero-height lazy image below the fold never enters the
                // viewport, so it would never load at all.
                width={1600}
                height={500}
                // A lone banner spans the whole main column (~1000px at 1680); two or more
                // share it. Describing it as 33vw made Next serve a 475px file into a
                // 739px slot, which upscaled the artwork.
                sizes={
                  section.items.length === 1
                    ? "(max-width: 940px) 100vw, 1000px"
                    : "(max-width: 940px) 100vw, 500px"
                }
                className="h-auto w-full"
              />
            ) : (
              // Text-only banners keep the design source's promo-card treatment.
              <div className="min-h-[150px] p-[26px]">
                {b.kicker ? (
                  <span className="block text-[11px] font-extrabold tracking-[1.5px] opacity-85">
                    {b.kicker}
                  </span>
                ) : null}
                {b.title ? (
                  <div className="mb-0.5 mt-1.5 font-sans text-[30px] font-extrabold leading-tight tracking-[-0.8px]">
                    {b.title}
                  </div>
                ) : null}
                {b.subtitle ? (
                  <div className="text-[13.5px] opacity-90">{b.subtitle}</div>
                ) : null}
                <span className="mt-3.5 inline-block rounded-[20px] bg-white/20 px-[15px] py-[7px] text-[12.5px] font-bold">
                  Shop now →
                </span>
              </div>
            )}
          </Link>
        ))}
      </section>
    );
  }

  if (section.kind === "lifestyle") {
    return (
      <section>
        <div className="mb-4">
          <SectionHeading>{section.label}</SectionHeading>
        </div>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {section.items.map((item) => (
            <Link
              key={item._id}
              href={lifestyleHref(item)}
              prefetch={false}
              className="relative flex aspect-square flex-col justify-end overflow-hidden rounded-app border border-line"
            >
              <Image
                src={item.imageUrl}
                alt={item.title || item.name || ""}
                fill
                sizes="(max-width: 640px) 50vw, 25vw"
                className="object-cover"
              />
              {item.title || item.name ? (
                <span className="relative bg-gradient-to-t from-black/70 to-transparent p-3 text-[12.5px] font-bold text-white">
                  {item.title || item.name}
                </span>
              ) : null}
            </Link>
          ))}
        </div>
      </section>
    );
  }

  return null;
}

import Link from "next/link";
import { Zap } from "lucide-react";
import { ProductGrid } from "@/components/product/ProductGrid";
import { SafeRemoteImage } from "@/components/ui/SafeRemoteImage";
import { isUnresolvableImageUrl } from "@/lib/imageUrl";
import { bannerHref } from "@/lib/bannerLinks";
import { BannerVideoButton } from "@/components/category/BannerVideoButton";
import { bannerCreativeVideo } from "@/lib/videoUrl";
import { PlaybackVideo } from "./PlaybackVideo";
import { AutoScrollRow } from "./AutoScrollRow";
import { DynamicHeroBanner } from "./DynamicHeroBanner";
import type { Product } from "@/types";
import type { HomeBanner, HomeCategory, HomeLifestyleItem } from "@/services/homeService";

/** One resolved home section, assembled server-side in page.tsx from the
 *  /customer/home payload + per-key /sections/:key/products fetches. */
export type ResolvedHomeSection =
  | { key: string; label: string; kind: "banners"; items: HomeBanner[]; layout?: string }
  | { key: string; label: string; kind: "lifestyle"; items: HomeLifestyleItem[] }
  | { key: string; label: string; kind: "products"; items: Product[]; error?: boolean }
  | { key: string; label: string; kind: "categories"; items: HomeCategory[] }
  | { key: string; label: string; kind: "announcement"; text: string; link?: string };

function lifestyleHref(item: HomeLifestyleItem): string {
  if (item.link) return item.link;
  if (item.redirectType === "category" && item.redirectValue) return `/category/${item.redirectValue}`;
  return "/";
}

/** The design's full-bleed hero maps to the backend's `hero` banner slot. A slot can mix
 *  `single` and `carousel` presentation modes across its banners, so the slot — not the first
 *  banner's mode — decides; any explicit "carousel" banner also forces the hero treatment. */
export function isHeroSection(section: ResolvedHomeSection): boolean {
  if (section.kind !== "banners") return false;
  if (section.layout === "hero") return true;
  if (section.layout) return false;
  return section.items.some((b) => b.slot === "hero" || b.presentationMode === "carousel");
}

function BannerCreative({
  banner,
  sizes,
  priority = false,
}: {
  banner: HomeBanner;
  sizes: string;
  priority?: boolean;
}) {
  const videoSrc = bannerCreativeVideo(banner);
  if (videoSrc) {
    return <PlaybackVideo src={videoSrc} playback={banner.videoPlayback} />;
  }
  return (
    <SafeRemoteImage
      src={bannerImageSrc(banner)}
      alt={banner.title?.trim() || "Banner"}
      fill
      sizes={sizes}
      className="object-cover object-center"
      fallbackClassName="object-contain opacity-40 p-8"
      priority={priority}
    />
  );
}

function bannerImageSrc(b: HomeBanner): string | undefined {
  const primary = typeof b.imageUrl === "string" ? b.imageUrl.trim() : "";
  if (primary) return primary;
  const fallback = typeof b.bannerImageUrl === "string" ? b.bannerImageUrl.trim() : "";
  return fallback || undefined;
}

/** CMS test uploads under `/sample banner/` 500 on CloudFront — skip so we never request them. */
function isUsableBannerImage(b: HomeBanner): boolean {
  const src = bannerImageSrc(b);
  if (!src || isUnresolvableImageUrl(src)) return false;
  const url = src.toLowerCase();
  return !url.includes("/sample%20banner/") && !url.includes("/sample banner/");
}

/** Deal/collection sections are admin-named in the Master Sheet. The backend has no
 *  deal-expiry field, so no countdown timer is rendered — a fabricated ticking clock
 *  would be dummy content. */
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
  if (section.kind === "announcement") {
    const body = <p className="text-center text-sm font-bold">{section.text}</p>;
    return (
      <section className="rounded-2xl border border-line bg-[#f3faf4] px-4 py-3 text-accent-dark">
        {section.link ? (
          <Link href={section.link} className="block text-accent-dark">
            {body}
          </Link>
        ) : (
          body
        )}
      </section>
    );
  }

  if (section.kind === "categories") {
    return (
      <section>
        <div className="mb-3">
          <SectionHeading>{section.label}</SectionHeading>
        </div>
        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
          {section.items.map((category) => (
            <Link
              key={category._id}
              href={`/category/${category.slug}`}
              className="flex w-[88px] shrink-0 flex-col items-center gap-2"
            >
              <span className="relative block h-[72px] w-[72px] overflow-hidden rounded-2xl bg-[#f3f4ef]">
                <SafeRemoteImage
                  src={category.imageUrl || category.cardImageUrl}
                  alt={category.name}
                  fill
                  sizes="72px"
                  className="object-cover"
                  fallbackClassName="object-contain opacity-40 p-3"
                />
              </span>
              <span className="line-clamp-2 text-center text-[12px] font-bold leading-tight">{category.name}</span>
            </Link>
          ))}
        </div>
      </section>
    );
  }

  if (section.kind === "products") {
    const timeLimited = isTimeLimitedSection(section);
    return (
      <section>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <SectionHeading>
            {timeLimited ? <Zap size={22} className="shrink-0 fill-warn text-warn" /> : null}
            {section.label}
          </SectionHeading>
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

  if (section.kind === "banners") {
    if (isHeroSection(section)) {
      return <DynamicHeroBanner banners={section.items} />;
    }

    // Image-only promo row — skip text/gradient dummies; CMS artwork carries its own copy.
    const imageBanners = section.items.filter(isUsableBannerImage);
    if (imageBanners.length === 0) return null;

    const count = imageBanners.length;
    const scrollRow = section.layout === "scroll" || section.key.startsWith("scroll_");
    const sideBySide = section.layout === "grid";

    if (scrollRow) {
      return (
        <AutoScrollRow label={section.label}>
          {imageBanners.map((b, i) => (
            <Link
              key={`${b._id}-${i}`}
              href={bannerHref(b)}
              prefetch={false}
              className="relative block aspect-[4/3] w-[min(78vw,320px)] shrink-0 overflow-hidden rounded-[14px] bg-[#f3f4ef] sm:rounded-[18px]"
              aria-label={b.title?.trim() || "Open banner"}
            >
              <SafeRemoteImage
                src={bannerImageSrc(b)}
                alt={b.title?.trim() || "Banner"}
                fill
                sizes="(max-width: 640px) 78vw, 320px"
                className="object-cover object-center"
                fallbackClassName="object-contain opacity-40 p-8"
              />
            </Link>
          ))}
        </AutoScrollRow>
      );
    }

    if (sideBySide) {
      return (
        <section
          aria-label={section.label}
          className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5 min-[900px]:gap-4"
        >
          {imageBanners.map((b, i) => (
            <Link
              key={`${b._id}-${i}`}
              href={bannerHref(b)}
              prefetch={false}
              className="relative block aspect-[365/310] w-full min-w-0 overflow-hidden rounded-[14px] bg-[#f3f4ef] sm:rounded-[18px] min-[941px]:rounded-[20px]"
              aria-label={b.title?.trim() || "Open banner"}
            >
              <SafeRemoteImage
                src={bannerImageSrc(b)}
                alt={b.title?.trim() || "Banner"}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1220px) 45vw, 520px"
                className="object-cover object-center"
                fallbackClassName="object-contain opacity-40 p-8"
              />
            </Link>
          ))}
        </section>
      );
    }

    // Two fruit promos (Ban-046 / Ban-047): full-width responsive pair — stack on
    // mobile, equal columns from sm up. Other multi-banner rows keep horizontal scroll.
    const isFruitPromoPair =
      count === 2 &&
      (section.key === "banner_scroll_mid_row" ||
        imageBanners.every((b) => b.bannerId === "Ban-046" || b.bannerId === "Ban-047"));

    if (isFruitPromoPair) {
      return (
        <section
          aria-label={section.label}
          className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5 min-[900px]:gap-4"
        >
          {imageBanners.map((b, i) => (
            <Link
              key={`${b._id}-${i}`}
              href={bannerHref(b)}
              prefetch={false}
              className="relative block aspect-[365/310] w-full min-w-0 overflow-hidden rounded-[14px] bg-[#f3f4ef] sm:rounded-[18px] min-[941px]:rounded-[20px]"
              aria-label={b.title?.trim() || "Open banner"}
            >
              <SafeRemoteImage
                src={bannerImageSrc(b)}
                alt={b.title?.trim() || "Banner"}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1220px) 45vw, 520px"
                className="object-cover object-center"
                fallbackClassName="object-contain opacity-40 p-8"
              />
            </Link>
          ))}
        </section>
      );
    }

    // Multi-banner rows (Master Sheet "Scroll Banner" rows): horizontally
    // scrollable wider cards so the landscape creatives read clearly.
    if (count > 1) {
      return (
        <AutoScrollRow label={section.label}>
          {imageBanners.map((b, i) => (
            <Link
              key={`${b._id}-${i}`}
              href={bannerHref(b)}
              prefetch={false}
              className="relative block aspect-[4/3] w-[min(85vw,380px)] shrink-0 overflow-hidden rounded-[14px] bg-[#f3f4ef] sm:rounded-[18px]"
              aria-label={b.title?.trim() || "Open banner"}
            >
              <SafeRemoteImage
                src={bannerImageSrc(b)}
                alt={b.title?.trim() || "Banner"}
                fill
                sizes="(max-width: 640px) 85vw, 380px"
                className="object-cover object-center"
                fallbackClassName="object-contain opacity-40 p-8"
              />
            </Link>
          ))}
        </AutoScrollRow>
      );
    }

    // Lone banner (Moringa/Honey) stays a full-width wide promo.
    // A mastersheet video link plays from the card under the banner.
    const single = imageBanners[0]!;
    const strip = section.layout === "strip" || section.key.startsWith("strip_");
    const creativeVideo = bannerCreativeVideo(single);
    const videoUrl = typeof single.videoUrl === "string" ? single.videoUrl.trim() : "";
    const videoTitle =
      single.title?.trim() || section.label.trim().replace(/\s+banner$/i, "") || "Banner";
    const frameClass = creativeVideo
      ? "relative block aspect-video w-full min-w-0 overflow-hidden rounded-[14px] bg-black sm:rounded-[18px]"
      : strip
        ? "relative block aspect-[3.4/1] w-full min-w-0 overflow-hidden rounded-[14px] bg-[#f3f4ef] sm:aspect-[6/1] min-[941px]:aspect-[8/1] sm:rounded-[18px]"
        : "relative block w-full min-w-0 overflow-hidden rounded-[14px] bg-[#f3f4ef] aspect-[2.2/1] sm:aspect-[3.4/1] min-[941px]:aspect-[4.5/1] sm:rounded-[18px]";
    return (
      <section className="relative grid w-full grid-cols-1">
        {creativeVideo ? (
          <div className={frameClass}>
            <PlaybackVideo src={creativeVideo} playback={single.videoPlayback} />
          </div>
        ) : (
          <Link
            href={bannerHref(single)}
            prefetch={false}
            className={frameClass}
            aria-label={single.title?.trim() || "Open banner"}
          >
            <BannerCreative banner={single} sizes="(max-width: 940px) 100vw, 1100px" />
          </Link>
        )}
        {videoUrl && !creativeVideo ? (
          <div className="mt-3 w-full">
            <BannerVideoButton
              videoUrl={videoUrl}
              title={videoTitle}
              playback={single.videoPlayback}
            />
          </div>
        ) : null}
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
          {section.items.map((item, i) => (
            <Link
              key={`${item._id}-${i}`}
              href={lifestyleHref(item)}
              prefetch={false}
              className="relative flex aspect-square flex-col justify-end overflow-hidden rounded-app border border-line"
            >
              <SafeRemoteImage
                src={item.imageUrl}
                alt={item.title || item.name || ""}
                fill
                sizes="(max-width: 640px) 50vw, 25vw"
                className="object-cover"
                fallbackClassName="object-contain opacity-40 p-6"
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

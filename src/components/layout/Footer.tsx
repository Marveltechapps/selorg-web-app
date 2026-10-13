"use client";

import Image from "next/image";
import Link from "next/link";
import { useAppConfig } from "@/context/AppConfigContext";
import { useCategories } from "@/context/CategoriesContext";
import { categoryHref } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { CleanFoodBadges } from "@/components/brand/CleanFood";
import { brand } from "@/brands";

function CleanFoodTrustStrip({ className }: { className?: string }) {
  if (!brand.copy.cleanFoodPromise) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2", className)}>
      <span className="text-[12.5px] font-extrabold text-white">{`${brand.wordmark} Clean Food Promise`}</span>
      <CleanFoodBadges tone="dark" size="sm" className="gap-1.5" />
    </div>
  );
}

// "About Us"/"Careers" used to point at `/pages/*`, which is neither a route in
// this app nor a published slug on `GET /pages/:slug`. Only real destinations here.
const COMPANY_LINKS = [
  { label: "Help & Support", href: "/help" },
  { label: "Policies", href: "/policies" },
  { label: "FAQ", href: "/faq" },
];

function StoreBadges({ className }: { className?: string }) {
  const { playStoreUrl, appStoreUrl } = useAppConfig();
  const badgeClass =
    "relative block h-[40px] w-[135px] shrink-0 overflow-hidden rounded-[5px] leading-none transition-opacity hover:opacity-90";
  const imageClass = "object-fill";
  if (!playStoreUrl && !appStoreUrl) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-2.5", className)}>
      {appStoreUrl ? (
      <a
        href={appStoreUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Download on the App Store"
        className={badgeClass}
      >
        <Image
          src="/badges/app-store.svg"
          alt="Download on the App Store"
          fill
          sizes="135px"
          className={imageClass}
          unoptimized
        />
      </a>
      ) : null}
      {playStoreUrl ? (
      <a
        href={playStoreUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Get it on Google Play"
        className={badgeClass}
      >
        <Image
          src="/badges/google-play.png"
          alt="Get it on Google Play"
          fill
          sizes="135px"
          className={imageClass}
        />
      </a>
      ) : null}
    </div>
  );
}

export function Footer({ className }: { className?: string } = {}) {
  // The Shop column used to hardcode slugs (`dairy`, `rice`, `dryfruits`) that
  // no category actually uses, so four of five links 404'd. Take the first few
  // real categories instead.
  const { categories } = useCategories();
  const shopLinks = [
    ...categories.slice(0, 4).map((c) => ({ label: c.name, href: categoryHref(c) })),
    { label: "Coupons & Offers", href: "/offers" },
  ];

  return (
    <footer className={cn("mt-5 w-full bg-[#20241c] text-[#c9ccc0]", className)}>
      {/* Compact mobile footer — full multi-column stays desktop */}
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 px-4 py-6 min-[861px]:hidden">
        <div className="flex items-center gap-3">
          <Image src={brand.logo} alt={brand.name} width={40} height={40} className="rounded-xl" />
          {brand.copy.footerShort ? (
            <p className="text-[12.5px] leading-relaxed text-[#9ba093]">{brand.copy.footerShort}</p>
          ) : null}
        </div>
        <CleanFoodTrustStrip />
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-[12.5px]">
          {[...COMPANY_LINKS, { label: "Offers", href: "/offers" }].map((l) => (
            <Link key={l.label} href={l.href} prefetch={false} className="hover:text-white">
              {l.label}
            </Link>
          ))}
        </div>
        <StoreBadges />
        <div className="border-t border-[#333a2c] pt-3 text-[11px] text-[#8a8f81]" suppressHydrationWarning>
          © {new Date().getFullYear()}{` ${brand.name}. All rights reserved.`}
        </div>
      </div>

      <div className="mx-auto hidden w-full max-w-[1680px] grid-cols-1 gap-9 px-4 pb-5 pt-11 sm:grid-cols-2 sm:px-8 min-[861px]:grid lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
        <div>
          <Image src={brand.logo} alt={brand.name} width={58} height={58} className="mb-3.5 rounded-[15px]" />
          {brand.copy.footerLong ? (
            <p className="max-w-[280px] text-[13px] leading-relaxed text-[#9ba093]">{brand.copy.footerLong}</p>
          ) : null}
        </div>

        <div>
          <div className="mb-3 text-sm font-extrabold text-white">Shop</div>
          <div className="flex flex-col gap-2.5 text-[13px]">
            {shopLinks.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                prefetch={false}
                className="text-[#c9ccc0] hover:text-white"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-3 text-sm font-extrabold text-white">Company</div>
          <div className="flex flex-col gap-2.5 text-[13px]">
            {COMPANY_LINKS.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                prefetch={false}
                className="text-[#c9ccc0] hover:text-white"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>

        {brand.playStoreUrl || brand.appStoreUrl ? (
          <div>
            <div className="mb-3 text-sm font-extrabold text-white">Get the app</div>
            <p className="mb-3 text-[13px] leading-relaxed text-[#9ba093]">
              Fresh deals, faster checkout.
            </p>
            <StoreBadges />
          </div>
        ) : null}
      </div>

      <div className="mx-auto hidden w-full max-w-[1680px] border-t border-[#333a2c] px-4 py-4 sm:px-8 min-[861px]:block">
        <CleanFoodTrustStrip />
      </div>

      <div className="mx-auto hidden w-full max-w-[1680px] flex-wrap items-center justify-between gap-2 border-t border-[#333a2c] px-4 py-[18px] text-xs text-[#8a8f81] sm:px-8 min-[861px]:flex">
        <span suppressHydrationWarning>© {new Date().getFullYear()}{` ${brand.name}. All rights reserved.`}</span>
        <span>Secure Payments · Fast Delivery · 24/7 Support</span>
      </div>
    </footer>
  );
}

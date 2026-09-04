"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CreditCard, Leaf } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import { useCouponList } from "@/hooks/useCouponList";
import { BANK_OFFERS } from "@/lib/constants";
import { contentService, type FaqItem } from "@/services/contentService";
import { homeService, type HomeBanner } from "@/services/homeService";
import type { Coupon } from "@/types";

function headline(c: Coupon): string {
  if (c.flat) return `₹${c.flat} OFF`;
  if (c.pct) return `${c.pct}% OFF`;
  return c.desc;
}

function minOrderLine(c: Coupon): string {
  return c.min ? `Min. order ₹${c.min}` : "No minimum order";
}

function bannerHref(b: HomeBanner): string {
  if (b.link) return b.link;
  if (b.redirectType === "category" && b.redirectValue) return `/category/${b.redirectValue}`;
  if (b.redirectType === "product" && b.redirectValue) return `/product/${b.redirectValue}`;
  return "/";
}

/** The promo cards an admin actually configured, taken from the `/home` payload's
 *  banner sections. Previously this grid was a hardcoded list whose category
 *  targets (`rice`, `dairy`) aren't real slugs, so every card was a dead link. */
function useOfferBanners(): HomeBanner[] {
  const [banners, setBanners] = useState<HomeBanner[]>([]);

  useEffect(() => {
    let cancelled = false;
    homeService.getHome().then((home) => {
      if (cancelled || !home) return;
      const isBanner = (v: unknown): v is HomeBanner =>
        !!v && typeof v === "object" && "slot" in (v as Record<string, unknown>);
      const all = Object.values(home.sections ?? {})
        .flatMap<unknown>((entries) => entries ?? [])
        .filter(isBanner);
      const unique = new Map(all.map((b) => [b._id, b]));
      setBanners([...unique.values()]);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return banners;
}

/** The "How offers work" copy lives in the CMS under the `Offers` FAQ category
 *  (`GET /faq?category=Offers`), the same source the Help Centre reads. */
function useOffersFaq(): FaqItem[] {
  const [faq, setFaq] = useState<FaqItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    contentService
      .getFaq("Offers")
      .then((result) => {
        if (!cancelled) setFaq(result.data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  return faq;
}

export function OffersClient() {
  const router = useRouter();
  const { couponApplied, setCoupon, applyCoupon, totals } = useCart();
  const { showToast } = useUI();
  const coupons = useCouponList(totals.sub);
  const banners = useOfferBanners();
  const faq = useOffersFaq();

  return (
    <div className="wrap pb-9 pt-[18px]">
      <button
        onClick={() => router.back()}
        className="mb-3.5 flex items-center gap-1.5 text-[13px] font-semibold text-muted hover:text-accent-dark"
      >
        <ArrowLeft size={18} /> Back
      </button>

      <section
        className="mb-[22px] rounded-[20px] px-[30px] py-[26px] text-white"
        style={{
          background: "linear-gradient(120deg, var(--color-accent), var(--color-accent-dark))",
        }}
      >
        <div className="flex items-center gap-1.5 text-xs font-bold opacity-85">
          <Leaf size={15} /> COUPONS &amp; OFFERS
        </div>
        <h1 className="mt-2 font-sans text-[28px] font-extrabold tracking-[-1px] sm:text-[34px]">
          Save more on every order
        </h1>
        <p className="mt-2 max-w-[520px] text-[15px] leading-relaxed opacity-90">
          Apply a coupon at checkout and stack a bank offer on top to save even more.
        </p>
      </section>

      {coupons.length > 0 ? (
        <section className="mb-[26px]">
          <h2 className="mb-4 font-sans text-[22px] font-extrabold tracking-[-0.6px]">
            Coupons for you
          </h2>
          <div className="grid grid-cols-1 gap-4 pdp:grid-cols-3">
            {coupons.map((c) => {
              const applied = couponApplied?.code === c.code;
              const head = headline(c);
              return (
                <div
                  key={c.code}
                  className="flex flex-col overflow-hidden rounded-app border border-line bg-white"
                >
                  <div className="border-b border-dashed border-accent bg-accent-tint px-5 py-[18px]">
                    <div className="font-sans text-[26px] font-extrabold tracking-[-0.6px] text-accent-dark">
                      {head}
                    </div>
                    {head !== c.desc ? (
                      <div className="mt-0.5 text-[13px] font-semibold text-[#5a6b47]">{c.desc}</div>
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col gap-2.5 px-5 py-[18px]">
                    <div className="text-[12.5px] text-muted">{c.cond}</div>
                    <div className="text-[12.5px] text-muted">{minOrderLine(c)}</div>
                    <div className="mt-auto flex items-center gap-2 pt-2.5">
                      <div className="flex-1 rounded-[10px] border border-dashed border-accent px-3 py-[9px] text-center text-[13px] font-extrabold tracking-[0.6px] text-accent-dark">
                        {c.code}
                      </div>
                      {applied ? (
                        <span className="px-1.5 text-[13px] font-extrabold text-accent-dark">
                          Applied
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            setCoupon(c.code);
                            void navigator.clipboard?.writeText(c.code);
                            applyCoupon(c.code);
                            showToast(`${c.code} copied`);
                          }}
                          className="rounded-[10px] bg-accent px-4 py-2.5 text-[12.5px] font-bold text-white"
                        >
                          Copy
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="mb-[26px]">
        <h2 className="mb-4 font-sans text-[22px] font-extrabold tracking-[-0.6px]">
          Bank &amp; payment offers
        </h2>
        <div className="grid grid-cols-1 gap-4 pdp:grid-cols-3">
          {BANK_OFFERS.map((b) => (
            <div
              key={b.title}
              className="flex items-start gap-3.5 rounded-app border border-line bg-white p-5"
            >
              <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[11px] bg-accent-tint">
                <CreditCard size={18} className="text-accent-dark" />
              </span>
              <div className="min-w-0">
                <span className="text-[10.5px] font-extrabold tracking-[1px] text-muted">
                  {b.tag}
                </span>
                <div className="mt-[3px] text-[15px] font-extrabold">{b.title}</div>
                <div className="mt-[3px] text-[12.5px] leading-[1.5] text-muted">{b.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {banners.length > 0 ? (
        <section className="mb-[26px]">
          <h2 className="mb-4 font-sans text-[22px] font-extrabold tracking-[-0.6px]">
            Deals for you
          </h2>
          <div className="grid grid-cols-1 gap-4 pdp:grid-cols-3">
            {banners.map((b) => (
              <Link
                key={b._id}
                href={bannerHref(b)}
                prefetch={false}
                className="relative flex min-h-[150px] flex-col justify-center overflow-hidden rounded-[20px] bg-accent p-[26px] text-white"
              >
                {b.imageUrl ? (
                  <>
                    <Image
                      src={b.imageUrl}
                      alt=""
                      fill
                      sizes="(max-width: 1024px) 100vw, 360px"
                      className="object-cover"
                    />
                    <span
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(90deg,rgba(20,34,10,.86) 0%,rgba(20,34,10,.55) 70%,rgba(20,34,10,.15) 100%)",
                      }}
                    />
                  </>
                ) : null}
                <div className="relative">
                  {b.kicker ? (
                    <span className="text-[11px] font-extrabold tracking-[1.5px] opacity-85">
                      {b.kicker}
                    </span>
                  ) : null}
                  {b.title ? (
                    <div className="my-[6px] font-sans text-[30px] font-extrabold leading-[1.05] tracking-[-0.8px]">
                      {b.title}
                    </div>
                  ) : null}
                  {b.subtitle ? <div className="text-[13.5px] opacity-90">{b.subtitle}</div> : null}
                  <span className="mt-3.5 inline-block w-fit rounded-[20px] bg-white/20 px-[15px] py-[7px] text-[12.5px] font-bold">
                    Shop now →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {faq.length > 0 ? (
        <section>
          <h2 className="mb-4 font-sans text-[22px] font-extrabold tracking-[-0.6px]">
            How offers work
          </h2>
          <div className="rounded-app border border-line bg-white px-[22px] py-1.5">
            {faq.map((f, i) => (
              <div
                key={f.id}
                className={i < faq.length - 1 ? "border-b border-line py-[18px]" : "py-[18px]"}
              >
                <div className="text-[14.5px] font-extrabold">{f.question}</div>
                <p className="mt-1.5 text-[13.5px] leading-[1.65] text-muted">{f.answer}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

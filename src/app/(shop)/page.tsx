import Link from "next/link";
import { getBestsellers, getFlashDeals } from "@/lib/products";
import { PRODUCTS } from "@/lib/data/catalog";
import { HeroBanner } from "@/components/home/HeroBanner";
import { PromoStrip, TrustGrid } from "@/components/home/PromoStrip";
import { CategoryBanners } from "@/components/home/CategoryBanners";
import { FlashDeals } from "@/components/home/FlashDeals";
import { CouponStrip } from "@/components/home/CouponStrip";
import { HomeSidebar } from "@/components/home/HomeSidebar";
import { HomeRightRail } from "@/components/home/HomeRightRail";
import { RecentlyViewedSection } from "@/components/home/RecentlyViewedSection";
import { ProductGrid } from "@/components/product/ProductGrid";

export default function HomePage() {
  const flashDeals = getFlashDeals(10);
  const bestsellers = getBestsellers(10);
  const recommended = PRODUCTS.slice(20, 30);

  return (
    <div className="mx-auto w-full max-w-[1680px] px-4 pb-9 pt-[18px] sm:px-8">
      <div className="grid grid-cols-1 items-start gap-[26px] lg:grid-cols-[210px_minmax(0,1fr)] xl:grid-cols-[252px_minmax(0,1fr)_320px]">
        <HomeSidebar />

        <div className="flex min-w-0 flex-col gap-7">
          <HeroBanner />
          <PromoStrip />
          <CategoryBanners />
          <FlashDeals products={flashDeals} />

          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-2xl font-extrabold tracking-tight">Coupons &amp; offers</h2>
              <Link href="/offers" className="text-sm font-bold text-accent-dark">
                View all offers →
              </Link>
            </div>
            <CouponStrip />
          </section>

          <section>
            <h2 className="mb-3 text-2xl font-extrabold tracking-tight">Bestsellers this week</h2>
            <ProductGrid products={bestsellers} />
          </section>

          <section className="rounded-[20px] border border-line bg-white p-[18px]">
            <TrustGrid />
          </section>

          <section>
            <h2 className="mb-3 text-2xl font-extrabold tracking-tight">Recommended for you</h2>
            <ProductGrid products={recommended} />
          </section>

          <RecentlyViewedSection />
        </div>

        <HomeRightRail />
      </div>
    </div>
  );
}

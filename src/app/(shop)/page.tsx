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
    <div className="mx-auto w-full max-w-[1680px] px-4 py-6 sm:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[210px_minmax(0,1fr)] xl:grid-cols-[252px_minmax(0,1fr)_320px]">
        <HomeSidebar />

        <div className="flex min-w-0 flex-col gap-8">
          <HeroBanner />
          <PromoStrip />
          <CategoryBanners />
          <FlashDeals products={flashDeals} />

          <section>
            <h2 className="mb-4 text-lg font-extrabold sm:text-xl">Offers &amp; Coupons</h2>
            <CouponStrip />
          </section>

          <section>
            <h2 className="mb-4 text-lg font-extrabold sm:text-xl">Bestsellers</h2>
            <ProductGrid products={bestsellers} />
          </section>

          <section>
            <h2 className="mb-4 text-lg font-extrabold sm:text-xl">Why shop with Selorg</h2>
            <TrustGrid />
          </section>

          <section>
            <h2 className="mb-4 text-lg font-extrabold sm:text-xl">Recommended for you</h2>
            <ProductGrid products={recommended} />
          </section>

          <RecentlyViewedSection />
        </div>

        <HomeRightRail />
      </div>
    </div>
  );
}

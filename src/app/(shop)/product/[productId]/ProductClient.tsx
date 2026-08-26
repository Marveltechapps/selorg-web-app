"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Zap } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAddresses } from "@/context/AddressContext";
import { useRecentlyViewed } from "@/context/RecentlyViewedContext";
import { decorateProduct } from "@/lib/products";
import { formatDiscountPct, formatMoney } from "@/lib/money";
import { PDP_INFO_ROWS } from "@/lib/constants";
import { getReviewSummary } from "@/lib/reviews";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Button } from "@/components/ui/Button";
import { StarRating } from "@/components/product/StarRating";
import { QuantityStepper } from "@/components/product/QuantityStepper";
import { VariantSelector } from "@/components/product/VariantSelector";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ReviewSummaryBlock } from "@/components/product/ReviewSummaryBlock";
import { ProductGrid } from "@/components/product/ProductGrid";
import type { Category, Product } from "@/types";

export function ProductClient({
  product,
  category,
  related,
}: {
  product: Product;
  category: Category;
  related: Product[];
}) {
  const { cart, cartVariant, addToCart, increment, decrement } = useCart();
  const { addresses, selectedAddr } = useAddresses();
  const { pushRecent } = useRecentlyViewed();
  const router = useRouter();
  const [variantIndex, setVariantIndex] = useState(cartVariant[product.id] ?? 0);
  const variant = product.variants[variantIndex] ?? product.variants[0]!;
  const decorated = decorateProduct(product, cart[product.id] ?? 0);
  const reviews = getReviewSummary(product.id);
  const selHasDiscount = variant.mrp > variant.price;
  const selDiscount = selHasDiscount ? Math.round((1 - variant.price / variant.mrp) * 100) : 0;
  const address = addresses.find((a) => a.id === selectedAddr);

  useEffect(() => {
    pushRecent(product.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  return (
    <div className="mx-auto w-full max-w-[1680px] px-4 py-6 sm:px-8">
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: category.name, href: `/category/${category.id}` },
          { label: product.name },
        ]}
      />

      <div className="mt-4 grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-12">
        <ProductGallery product={product} hasDiscount={decorated.hasDiscount} />

        <div className="flex flex-col gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wide text-accent-dark">{product.brand}</span>
            <h1 className="mt-1.5 font-sans text-2xl font-extrabold leading-tight sm:text-[32px]">{product.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-3.5">
              <span className="flex items-center gap-1 rounded-lg bg-accent-tint px-2.5 py-1 text-[13px] font-extrabold text-accent-dark">
                <StarRating rating={product.rating} showValue={false} size={13} />
                {product.rating.toFixed(1)}
              </span>
              <span className="text-[13px] text-muted">{product.sold}+ sold</span>
              <span className="text-[13px] font-bold text-accent-dark">🌿 Certified Organic</span>
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-3">
              <span className="font-sans text-[34px] font-extrabold">{formatMoney(variant.price)}</span>
              {selHasDiscount ? (
                <>
                  <span className="text-lg text-muted line-through">{formatMoney(variant.mrp)}</span>
                  <span className="text-sm font-extrabold text-warn">{formatDiscountPct(selDiscount)}</span>
                </>
              ) : null}
            </div>
            <div className="mt-1 text-xs text-muted">Inclusive of all taxes</div>
          </div>

          <div>
            <h3 className="mb-2.5 text-sm font-extrabold">Select variant</h3>
            <VariantSelector variants={product.variants} selected={variantIndex} onSelect={setVariantIndex} />
          </div>

          <div className="flex gap-3 pt-2">
            {decorated.oos ? (
              <Button disabled variant="outline" className="flex-1" size="lg">
                Out of stock
              </Button>
            ) : decorated.inCart ? (
              <>
                <QuantityStepper
                  qty={decorated.qty}
                  onInc={() => increment(product.id)}
                  onDec={() => decrement(product.id)}
                  className="h-14 flex-1 justify-center rounded-2xl text-lg"
                />
                <Button onClick={() => router.push("/checkout")} size="lg" className="flex-1">
                  Go to checkout
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="secondary"
                  size="lg"
                  className="flex-1"
                  onClick={() => addToCart(product.id, variantIndex)}
                >
                  Add to cart
                </Button>
                <Button
                  size="lg"
                  className="flex-1"
                  onClick={() => {
                    addToCart(product.id, variantIndex);
                    router.push("/checkout");
                  }}
                >
                  Buy now
                </Button>
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex items-center gap-2.5 rounded-xl border border-line p-3.5">
              <Zap size={20} className="shrink-0 text-accent-dark" />
              <div>
                <div className="text-[13px] font-extrabold">12 min delivery</div>
                <div className="text-[11.5px] text-muted">
                  To {address?.area ?? "your address"}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-line p-3.5">
              <RefreshCw size={20} className="shrink-0 text-accent-dark" />
              <div>
                <div className="text-[13px] font-extrabold">Easy returns</div>
                <div className="text-[11.5px] text-muted">On-delivery check</div>
              </div>
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <h3 className="mb-2 text-[15px] font-extrabold">About this product</h3>
            <p className="text-sm leading-relaxed text-[#4a4d43]">
              Sourced fresh from certified organic farms, our {product.name} is handpicked for
              quality and delivered at peak freshness. No pesticides, no preservatives — just
              clean, wholesome goodness for your family.
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-x-2 gap-y-0">
              <InfoRow label="Brand" value={product.brand} />
              <InfoRow label="Net weight" value={variant.label} />
              <InfoRow label="Shelf life" value={PDP_INFO_ROWS.shelfLife} />
              <InfoRow label="Origin" value={PDP_INFO_ROWS.origin} />
              <InfoRow label="Type" value={PDP_INFO_ROWS.type} />
              <InfoRow label="Storage" value={PDP_INFO_ROWS.storage} />
            </dl>
          </div>
        </div>
      </div>

      <section className="mt-12">
        <h2 className="mb-5 text-xl font-extrabold">Ratings &amp; reviews</h2>
        <ReviewSummaryBlock summary={reviews} />
      </section>

      {related.length > 0 ? (
        <section className="mt-12">
          <h2 className="mb-5 text-xl font-extrabold">You might also like</h2>
          <ProductGrid products={related} />
        </section>
      ) : null}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="border-b border-line py-2.5 text-[13px] text-muted">{label}</dt>
      <dd className="border-b border-line py-2.5 text-right text-[13px] font-bold">{value}</dd>
    </>
  );
}

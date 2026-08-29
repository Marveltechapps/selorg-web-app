"use client";

import { useRecentlyViewed } from "@/context/RecentlyViewedContext";
import { getProductById } from "@/lib/products";
import { ProductGrid } from "@/components/product/ProductGrid";

export function RecentlyViewedSection() {
  const { recentViewedIds } = useRecentlyViewed();
  const products = recentViewedIds
    .map((id) => getProductById(id))
    .filter((p): p is NonNullable<typeof p> => !!p);

  if (products.length === 0) return null;

  return (
    <section>
      <h2 className="mb-4 text-lg font-extrabold sm:text-xl">Recently viewed</h2>
      <ProductGrid products={products} />
    </section>
  );
}

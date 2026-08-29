"use client";

import { Zap } from "lucide-react";
import { useCountdown } from "@/hooks/useCountdown";
import { ProductGrid } from "@/components/product/ProductGrid";
import type { Product } from "@/types";

export function FlashDeals({ products }: { products: Product[] }) {
  const countdown = useCountdown();
  if (products.length === 0) return null;

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-extrabold sm:text-xl">
          <Zap size={20} className="fill-star text-star" /> Flash Deals
        </h2>
        <span
          className="rounded-[10px] border px-3 py-1.5 text-[13px] font-extrabold text-warn"
          style={{ background: "#fff2ef", borderColor: "#ffd9cf" }}
        >
          Ends in {countdown}
        </span>
      </div>
      <ProductGrid products={products} />
    </section>
  );
}

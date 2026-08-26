"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { formatDiscountPct } from "@/lib/money";
import type { Product } from "@/types";

export function ProductGallery({
  product,
  hasDiscount,
}: {
  product: Product;
  hasDiscount: boolean;
}) {
  const images = [product.photo, product.photo, product.photo];
  const [active, setActive] = useState(0);

  return (
    <div className="flex flex-col gap-[14px] pdp:sticky pdp:top-[130px]">
      <div className="relative h-[440px] w-full overflow-hidden rounded-[22px] border border-line bg-white">
        <Image src={images[active]!} alt={product.name} fill sizes="(max-width: 900px) 100vw, 560px" className="object-cover" priority />
        {hasDiscount ? (
          <span className="absolute left-[18px] top-[18px] rounded-[10px] bg-warn px-3 py-1.5 text-[13px] font-extrabold text-white">
            {formatDiscountPct(product.discount)}
          </span>
        ) : null}
        {!product.stock ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/[.66] text-lg font-extrabold text-warn">
            OUT OF STOCK
          </div>
        ) : null}
      </div>
      <div className="flex gap-3">
        {images.map((src, i) => (
          <button
            key={i}
            onClick={() => setActive(i)}
            className={cn(
              "relative h-[78px] flex-1 overflow-hidden rounded-[14px] border-[1.5px] bg-white",
              active === i ? "border-accent" : "border-line",
            )}
          >
            <Image src={src} alt="" fill sizes="120px" className="object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { formatDiscountPct, formatMoney } from "@/lib/money";
import { decorateProduct } from "@/lib/products";
import type { Product } from "@/types";
import { QuantityStepper } from "./QuantityStepper";
import { StarRating } from "./StarRating";

export function ProductCard({ product }: { product: Product }) {
  const { cart, addToCart, increment, decrement } = useCart();
  const decorated = decorateProduct(product, cart[product.id] ?? 0);

  return (
    <Link
      href={`/product/${product.id}`}
      prefetch={false}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-20px_rgba(40,60,20,0.45)]"
    >
      {decorated.hasDiscount ? (
        <span className="absolute left-2.5 top-2.5 z-10 rounded-lg bg-warn px-2 py-1 text-[11px] font-extrabold text-white">
          {formatDiscountPct(product.discount)}
        </span>
      ) : null}

      <div className="relative h-[170px] border-b border-black/5 bg-white">
        <Image
          src={product.photo}
          alt={product.name}
          fill
          sizes="(max-width: 560px) 45vw, 200px"
          className="object-cover"
        />
        {decorated.oos ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/72 text-[13px] font-extrabold tracking-wide text-warn">
            OUT OF STOCK
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">
          <StarRating rating={product.rating} showValue={false} />
          {product.rating.toFixed(1)}
          <span className="opacity-50">·</span>
          {product.unit}
        </div>
        <div className="min-h-[35px] text-[13.5px] font-bold leading-tight text-ink">
          {product.name}
        </div>
        {decorated.showOnly ? (
          <div className="text-[11px] font-bold text-warn">Only {product.only} left</div>
        ) : null}
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div className="flex flex-col leading-tight">
            <span className="text-base font-extrabold text-ink">{formatMoney(product.price)}</span>
            {decorated.hasDiscount ? (
              <span className="text-xs text-muted line-through">{formatMoney(product.mrp)}</span>
            ) : null}
          </div>

          {decorated.oos ? (
            <button
              disabled
              className="h-9 cursor-not-allowed rounded-[10px] border-[1.5px] border-line bg-[#f4f4ef] px-3.5 text-xs font-extrabold text-[#9a9c93]"
            >
              Notify
            </button>
          ) : decorated.inCart ? (
            <QuantityStepper
              qty={decorated.qty}
              onInc={() => increment(product.id)}
              onDec={() => decrement(product.id)}
            />
          ) : (
            <button
              onClick={(e) => {
                e.preventDefault();
                addToCart(product.id);
              }}
              className="h-9 rounded-[10px] border-[1.5px] border-accent bg-accent-tint px-5 text-[13px] font-extrabold text-accent-dark"
            >
              ADD
            </button>
          )}
        </div>
      </div>
    </Link>
  );
}

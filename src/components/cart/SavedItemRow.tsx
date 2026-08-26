"use client";

import Image from "next/image";
import { useCart } from "@/context/CartContext";
import { formatMoney } from "@/lib/money";
import type { CartLine } from "@/types";

export function SavedItemRow({ line }: { line: CartLine }) {
  const { moveToCart } = useCart();

  return (
    <div className="flex items-center gap-3.5 rounded-2xl border border-line bg-white p-4">
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line">
        <Image src={line.product.photo} alt={line.product.name} fill sizes="64px" className="object-cover" />
      </div>
      <div className="flex flex-1 flex-col gap-1">
        <span className="text-sm font-bold">{line.product.name}</span>
        <span className="text-xs font-extrabold">{formatMoney(line.product.price)}</span>
      </div>
      <button
        onClick={() => moveToCart(line.product.id)}
        className="rounded-lg border border-accent bg-accent-tint px-3.5 py-2 text-xs font-extrabold text-accent-dark"
      >
        Move to cart
      </button>
    </div>
  );
}

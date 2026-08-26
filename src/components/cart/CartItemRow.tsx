"use client";

import Image from "next/image";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatMoney } from "@/lib/money";
import { QuantityStepper } from "@/components/product/QuantityStepper";
import type { CartLine } from "@/types";

export function CartItemRow({ line }: { line: CartLine }) {
  const { increment, decrement, removeItem, saveForLater } = useCart();

  return (
    <div className="flex gap-3.5 rounded-2xl border border-line bg-white p-4">
      <Link href={`/product/${line.product.id}`} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line">
        <Image src={line.product.photo} alt={line.product.name} fill sizes="80px" className="object-cover" />
      </Link>
      <div className="flex flex-1 flex-col gap-1">
        <Link href={`/product/${line.product.id}`} className="text-sm font-bold text-ink">
          {line.product.name}
        </Link>
        <span className="text-xs text-muted">{line.variant.label}</span>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-extrabold">{formatMoney(line.lineTotal)}</span>
            {line.variant.mrp > line.variant.price ? (
              <span className="text-xs text-muted line-through">{formatMoney(line.lineMrpTotal)}</span>
            ) : null}
          </div>
          <QuantityStepper
            qty={line.qty}
            size="sm"
            onInc={() => increment(line.product.id)}
            onDec={() => decrement(line.product.id)}
          />
        </div>
        <div className="mt-1 flex gap-4">
          <button
            onClick={() => saveForLater(line.product.id)}
            className="text-xs font-bold text-accent-dark"
          >
            Save for later
          </button>
          <button
            onClick={() => removeItem(line.product.id)}
            className="flex items-center gap-1 text-xs font-bold text-warn"
          >
            <Trash2 size={12} /> Remove
          </button>
        </div>
      </div>
    </div>
  );
}

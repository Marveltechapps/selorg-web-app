"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingCart, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import { formatMoney } from "@/lib/money";
import { QuantityStepper } from "@/components/product/QuantityStepper";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

export function CartDrawer() {
  const { drawerOpen, closeDrawer } = useUI();
  const { lines, totals, increment, decrement } = useCart();
  const router = useRouter();

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/45 animate-fadeIn" onClick={closeDrawer}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl animate-drawerIn"
      >
        <div className="flex items-center justify-between border-b border-line p-5">
          <h2 className="text-lg font-extrabold">Your Cart</h2>
          <button onClick={closeDrawer} aria-label="Close cart">
            <X size={20} />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState icon={ShoppingCart} title="Your cart is empty" subtitle="Add fresh organic picks to get started." />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5">
            <div className="flex flex-col gap-4">
              {lines.map((l) => (
                <div key={l.product.id} className="flex gap-3">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line">
                    <Image src={l.product.photo} alt={l.product.name} fill sizes="64px" className="object-cover" />
                  </div>
                  <div className="flex flex-1 flex-col gap-1">
                    <span className="text-[13.5px] font-bold leading-tight">{l.product.name}</span>
                    <span className="text-xs text-muted">{l.variant.label}</span>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="text-sm font-extrabold">{formatMoney(l.lineTotal)}</span>
                      <QuantityStepper
                        qty={l.qty}
                        size="sm"
                        onInc={() => increment(l.product.id)}
                        onDec={() => decrement(l.product.id)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {lines.length > 0 ? (
          <div className="flex flex-col gap-3 border-t border-line p-5">
            <div className="flex items-center justify-between text-sm font-semibold text-muted">
              <span>Subtotal</span>
              <span className="text-ink">{formatMoney(totals.sub)}</span>
            </div>
            <div className="flex items-center justify-between text-lg font-extrabold">
              <span>Total</span>
              <span>{formatMoney(totals.grand)}</span>
            </div>
            <Button
              onClick={() => {
                closeDrawer();
                router.push("/checkout");
              }}
              className="w-full"
            >
              Proceed to checkout
            </Button>
            <Link
              href="/cart"
              onClick={closeDrawer}
              className="text-center text-sm font-bold text-accent-dark"
            >
              View full cart
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}

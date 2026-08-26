"use client";

import Image from "next/image";
import Link from "next/link";
import { Package, Search, ShoppingCart, Tag, User } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { LocationPicker } from "./LocationPicker";
import { useUI } from "@/context/UIContext";
import { CATEGORIES } from "@/lib/data/catalog";

export function Header() {
  const { totals } = useCart();
  const { openDrawer } = useUI();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1680px] items-center gap-4 px-4 py-3 sm:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <Image src="/selorg-logo.png" alt="Selorg" width={40} height={40} className="rounded-xl" />
          <span className="hidden text-lg font-extrabold tracking-tight sm:block">Selorg</span>
        </Link>

        <LocationPicker />

        <div className="relative hidden min-w-[120px] flex-1 lg:block">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            placeholder="Search for fresh produce, dairy, staples…"
            className="h-[46px] w-full rounded-[13px] border-[1.5px] border-line bg-white pl-[42px] pr-4 text-sm font-medium outline-none focus:border-accent"
          />
        </div>

        <Link
          href="/offers"
          className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold hover:bg-black/5 lg:flex"
        >
          <Tag size={18} /> Offers
        </Link>
        <Link
          href="/orders"
          className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold hover:bg-black/5 lg:flex"
        >
          <Package size={18} /> Orders
        </Link>
        <Link
          href="/account/profile"
          className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold hover:bg-black/5 lg:flex"
        >
          <User size={18} /> Account
        </Link>

        <button
          onClick={openDrawer}
          className="relative ml-auto flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-extrabold text-white lg:ml-0"
        >
          <ShoppingCart size={18} />
          <span className="hidden sm:inline">Cart</span>
          {totals.count > 0 ? (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-warn px-1 text-[11px] font-extrabold text-white">
              {totals.count}
            </span>
          ) : null}
        </button>
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-line px-4 py-2.5 lg:hidden">
        {CATEGORIES.map((c) => (
          <Link
            key={c.id}
            href={`/category/${c.id}`}
            className="shrink-0 rounded-full bg-accent-tint px-3.5 py-1.5 text-xs font-bold text-accent-dark"
          >
            {c.name}
          </Link>
        ))}
      </div>
    </header>
  );
}

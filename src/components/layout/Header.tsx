"use client";

import Image from "next/image";
import Link from "next/link";
import { Package, Search, ShoppingCart, Tag, User, Zap } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { LocationPicker } from "./LocationPicker";
import { useUI } from "@/context/UIContext";
import { useAuth } from "@/context/AuthContext";
import { CATEGORIES } from "@/lib/data/catalog";

export function Header() {
  const { totals } = useCart();
  const { openDrawer } = useUI();
  const { auth, profile } = useAuth();

  const initials = profile.name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      {!auth.loggedIn ? (
        <div
          className="flex flex-wrap items-center justify-center gap-2.5 px-4 py-2 text-center text-[13px] font-semibold text-white"
          style={{ background: "linear-gradient(90deg, var(--color-accent-dark), var(--color-accent))" }}
        >
          <Zap size={15} className="shrink-0 fill-white" />
          <span>Free delivery on your first order over ₹199 · Fresh &amp; organic, delivered in 12 minutes</span>
          <Link
            href="/category/vegetables"
            className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-accent-dark"
          >
            Shop Now
          </Link>
        </div>
      ) : null}

      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="mx-auto flex h-[70px] w-full max-w-[1680px] items-center gap-4 px-4 sm:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <Image src="/selorg-logo.png" alt="Selorg" width={56} height={56} className="rounded-2xl object-cover" />
          </Link>

          <div className="hidden shrink-0 lg:block">
            <LocationPicker />
          </div>

          <div className="relative min-w-[120px] flex-1">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              placeholder="Search for fresh produce, dairy, staples…"
              className="h-[46px] w-full rounded-[13px] border-[1.5px] border-line bg-white pl-[42px] pr-4 text-sm font-medium outline-none focus:border-accent"
            />
          </div>

          <Link
            href="/offers"
            className="hidden shrink-0 flex-col items-center gap-0.5 px-1.5 text-[11px] font-bold text-warn lg:flex"
          >
            <Tag size={18} />
            Offers
          </Link>
          <Link
            href="/orders"
            className="hidden shrink-0 flex-col items-center gap-0.5 px-1.5 text-[11px] font-semibold text-ink lg:flex"
          >
            <Package size={18} />
            Orders
          </Link>
          <Link href="/account/profile" className="flex shrink-0 items-center gap-2 px-1">
            <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-accent-tint text-sm font-extrabold text-accent-dark">
              {auth.loggedIn ? initials || "U" : <User size={16} />}
            </span>
            <span className="hidden text-[13.5px] font-bold lg:inline">
              {auth.loggedIn ? profile.name.split(" ")[0] : "Account"}
            </span>
          </Link>

          <button
            onClick={openDrawer}
            className="relative flex h-[46px] shrink-0 items-center gap-2 rounded-[13px] bg-accent px-[18px] text-sm font-bold text-white"
          >
            <ShoppingCart size={18} />
            <span className="hidden sm:inline">Cart</span>
            {totals.count > 0 ? (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-extrabold text-accent-dark">
                {totals.count}
              </span>
            ) : null}
          </button>
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-line px-4 pb-2.5 pt-2.5 lg:hidden">
          <div className="shrink-0">
            <LocationPicker compact />
          </div>
          {CATEGORIES.map((c) => (
            <Link
              key={c.id}
              href={`/category/${c.id}`}
              className="shrink-0 whitespace-nowrap rounded-full border border-line px-3.5 py-1.5 text-xs font-semibold text-ink"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </header>
    </>
  );
}

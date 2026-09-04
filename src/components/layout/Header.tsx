"use client";

import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Bell, Package, Search, ShoppingCart, Tag, User, Zap } from "lucide-react";
import { useState, useRef, useEffect, type FormEvent, type KeyboardEvent } from "react";
import { useMounted } from "@/hooks/useMounted";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useCart } from "@/context/CartContext";
import { LocationPicker } from "./LocationPicker";
import { useUI } from "@/context/UIContext";
import { useAppConfig } from "@/context/AppConfigContext";
import { useAuth } from "@/context/AuthContext";
import { useCategories } from "@/context/CategoriesContext";
import { useNotificationsInbox } from "@/context/NotificationsInboxContext";
import { useOrders } from "@/context/OrdersContext";
import { useDelivery } from "@/context/DeliveryContext";
import { categoryHref } from "@/lib/categories";
import { productService } from "@/services/productService";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/cn";

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const mounted = useMounted();
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<
    { name: string; imageUrl?: string; price?: number }[]
  >([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebouncedValue(searchQuery, 300);
  const { totals } = useCart();
  const { openDrawer } = useUI();
  const { authReady, auth, profile } = useAuth();
  const { categories, loading: categoriesLoading } = useCategories();
  const { pricing, searchPlaceholder } = useAppConfig();
  const { unreadCount } = useNotificationsInbox();
  const { activeOrder } = useOrders();
  const { promiseText } = useDelivery();

  const showPromo = mounted && authReady && !auth.loggedIn;
  const showAuthed = mounted && authReady && auth.loggedIn;
  const deliveryLabel = promiseText ?? "fast delivery";

  const initials = profile.name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (q.length < 1) {
      const timer = window.setTimeout(() => {
        setSuggestions([]);
        setSuggestionsLoading(false);
      }, 0);
      return () => window.clearTimeout(timer);
    }
    let cancelled = false;
    const startTimer = window.setTimeout(() => setSuggestionsLoading(true), 0);
    productService.getSearchSuggestions(q).then((items) => {
      if (!cancelled) {
        setSuggestions(items);
        setSuggestionsLoading(false);
        setSuggestionsOpen(true);
        setHighlightIndex(-1);
      }
    });
    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
    };
  }, [debouncedQuery]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSuggestionsOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const goToSearch = (q: string) => {
    const trimmed = q.trim();
    if (trimmed.length >= 2) {
      setSuggestionsOpen(false);
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const onSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (highlightIndex >= 0 && suggestions[highlightIndex]) {
      goToSearch(suggestions[highlightIndex].name);
      return;
    }
    goToSearch(searchQuery);
  };

  const onSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!suggestionsOpen || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Escape") {
      setSuggestionsOpen(false);
    }
  };

  return (
    <div className="contents">
      {showPromo ? (
        <div
          className="flex flex-wrap items-center justify-center gap-2.5 px-4 py-2 text-center text-[13px] font-semibold text-white"
          style={{ background: "linear-gradient(90deg, var(--color-accent-dark), var(--color-accent))" }}
        >
          <Zap size={15} className="shrink-0 fill-white" />
          <span>
            Free delivery on orders over {formatMoney(pricing.freeDeliveryThreshold)} · Fresh &amp;
            organic, delivered in {deliveryLabel}
          </span>
          <Link
            href={categories[0] ? categoryHref(categories[0]) : "/"}
            className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-accent-dark"
          >
            Shop Now
          </Link>
        </div>
      ) : null}

      {activeOrder && showAuthed ? (
        <Link
          href={`/orders/${activeOrder.id}`}
          className="flex items-center justify-center gap-2 bg-accent-tint px-4 py-2 text-center text-[12.5px] font-bold text-accent-dark"
        >
          <Package size={14} />
          Active order · {activeOrder.status} · {activeOrder.eta}
        </Link>
      ) : null}

      <header className="sticky top-0 z-40 border-b border-line bg-white" suppressHydrationWarning>
        <div className="wrap flex h-[70px] items-center gap-4">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <Image src="/selorg-logo.png" alt="Selorg" width={56} height={56} className="rounded-2xl object-cover" />
          </Link>

          <div className="hidden shrink-0 min-[861px]:block">
            <LocationPicker />
          </div>

          <div ref={searchRef} className="relative min-w-[120px] flex-1">
            <form onSubmit={onSearchSubmit}>
              <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-muted" />
              <input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSuggestionsOpen(true);
                }}
                onFocus={() => suggestions.length > 0 && setSuggestionsOpen(true)}
                onKeyDown={onSearchKeyDown}
                placeholder={searchPlaceholder}
                className="h-[46px] w-full rounded-[13px] border-[1.5px] border-line bg-white pl-[42px] pr-4 text-sm font-medium outline-none focus:border-accent"
                autoComplete="off"
                suppressHydrationWarning
              />
            </form>

            {suggestionsOpen && searchQuery.trim().length >= 1 ? (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-[13px] border border-line bg-white shadow-lg">
                {suggestionsLoading ? (
                  <div className="px-4 py-3 text-sm text-muted">Searching…</div>
                ) : suggestions.length === 0 ? (
                  <div className="px-4 py-3 text-sm text-muted">No suggestions — press Enter to search</div>
                ) : (
                  suggestions.map((s, i) => (
                    <button
                      key={`${s.name}-${i}`}
                      type="button"
                      onClick={() => goToSearch(s.name)}
                      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-accent-tint ${
                        i === highlightIndex ? "bg-accent-tint" : ""
                      }`}
                    >
                      <span className="flex-1 font-semibold">{s.name}</span>
                      {s.price != null ? (
                        <span className="text-xs font-bold text-accent-dark">{formatMoney(s.price)}</span>
                      ) : null}
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>

          <Link
            href="/offers"
            className="hidden shrink-0 flex-col items-center gap-0.5 px-1.5 text-[11px] font-bold text-warn min-[861px]:flex"
          >
            <Tag size={18} />
            Offers
          </Link>
          <Link
            href="/orders"
            className="hidden shrink-0 flex-col items-center gap-0.5 px-1.5 text-[11px] font-semibold text-ink min-[861px]:flex"
          >
            <Package size={18} />
            Orders
          </Link>
          <Link
            href="/account/notifications"
            className="relative hidden shrink-0 flex-col items-center gap-0.5 px-1.5 text-[11px] font-semibold text-ink min-[861px]:flex"
          >
            <Bell size={18} />
            Alerts
            {showAuthed && unreadCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-warn px-1 text-[10px] font-extrabold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </Link>
          <Link href="/account/profile" className="flex shrink-0 items-center gap-2 px-1">
            <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-accent-tint text-sm font-extrabold text-accent-dark">
              {showAuthed ? initials || "U" : <User size={16} />}
            </span>
            <span className="hidden text-[13.5px] font-bold min-[861px]:inline">
              {showAuthed ? profile.name.split(" ")[0] : "Account"}
            </span>
          </Link>

          <button
            onClick={openDrawer}
            className="relative flex h-[46px] shrink-0 items-center gap-2 rounded-[13px] bg-accent px-[18px] text-sm font-bold text-white"
          >
            <ShoppingCart size={18} />
            <span className="hidden min-[861px]:inline">Cart</span>
            {mounted && totals.count > 0 ? (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-extrabold text-accent-dark">
                {totals.count}
              </span>
            ) : null}
          </button>
        </div>

        <div className="wrap no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-line pb-2.5 pt-2.5 min-[861px]:hidden">
          <div className="shrink-0">
            <LocationPicker compact />
          </div>
          {categoriesLoading
            ? Array.from({ length: 6 }, (_, i) => (
                <span
                  key={`cat-skeleton-${i}`}
                  className="h-[29px] w-20 shrink-0 animate-pulse rounded-full border border-line bg-line/40"
                />
              ))
            : null}
          {categories.map((c) => {
            const href = categoryHref(c);
            const active = pathname === href;
            return (
              <Link
                key={c.id}
                href={href}
                prefetch={false}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-full border border-line px-3.5 py-1.5 text-[12.5px]",
                  active ? "bg-accent-tint font-extrabold text-accent-dark" : "font-semibold text-muted",
                )}
              >
                {c.name}
              </Link>
            );
          })}
        </div>
      </header>
    </div>
  );
}

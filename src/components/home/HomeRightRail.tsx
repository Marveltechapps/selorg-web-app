"use client";

import Link from "next/link";
import { PackageSearch, User, Wallet } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useOrders } from "@/context/OrdersContext";
import { useWallet } from "@/context/WalletContext";
import { decorateOrder } from "@/lib/orders";
import { formatMoney } from "@/lib/money";

export function HomeRightRail() {
  const { authReady, auth, profile } = useAuth();
  const { wallet } = useWallet();
  const { orders } = useOrders();

  const isLoggedIn = authReady && auth.loggedIn;

  const activeOrder = orders
    .map(decorateOrder)
    .find((o) => !o.cancelled && !o.isDelivered);

  return (
    <aside className="hidden min-[1221px]:sticky min-[1221px]:top-[135px] min-[1221px]:flex min-[1221px]:flex-col min-[1221px]:gap-4">
      <div
        className="rounded-2xl p-[18px] text-white"
        style={{ background: "linear-gradient(150deg, var(--color-accent), var(--color-accent-dark))" }}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-white/20">
            <User size={16} />
          </span>
          <div>
            <div className="text-[15px] font-extrabold">
              {isLoggedIn ? `Hi, ${profile.name.split(" ")[0]}` : "Welcome"}
            </div>
            <div className="text-xs opacity-90">
              {isLoggedIn ? "Great to see you again" : "Sign in for faster checkout"}
            </div>
          </div>
        </div>

        <Link
          href="/account/wallet"
          className="mt-3.5 flex items-center gap-2.5 rounded-xl bg-white/[.14] px-3.5 py-3 text-left"
        >
          <Wallet size={18} />
          <span className="flex-1">
            <span className="block text-[13.5px] font-extrabold text-white">Selorg Wallet</span>
            <span className="block text-[11.5px] opacity-90">
              {isLoggedIn ? `Balance ${formatMoney(wallet.balance)}` : "Sign in to see your balance"}
            </span>
          </span>
          <span className="text-[15px] opacity-80">›</span>
        </Link>

        <Link
          href={isLoggedIn ? "/account/profile" : "/auth"}
          className="mt-3 flex h-[42px] items-center justify-center rounded-[11px] bg-white text-sm font-extrabold text-accent-dark"
        >
          {isLoggedIn ? "My Account" : "Sign in"}
        </Link>
      </div>

      <div className="rounded-2xl border border-line bg-white p-[18px]">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="text-[15px] font-extrabold">Track Your Order</div>
          <Link href="/orders" className="text-[12.5px] font-bold text-accent-dark">
            View All
          </Link>
        </div>

        {activeOrder ? (
          <Link
            href={`/orders/${activeOrder.id}`}
            className="block rounded-xl border border-line p-[13px]"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[11.5px] font-extrabold uppercase tracking-wide"
                style={{ color: activeOrder.statusColor }}
              >
                {activeOrder.status}
              </span>
              <span className="text-[11.5px] font-semibold text-muted">#{activeOrder.id}</span>
            </div>
            <div className="my-2 h-[5px] overflow-hidden rounded-full" style={{ background: "#eeefe7" }}>
              <span
                className="block h-[5px] rounded-full"
                style={{
                  background: activeOrder.statusColor,
                  width: `${Math.max(8, Math.min(100, Math.round(((activeOrder.statusIndex + 1) / 5) * 100)))}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-bold">{activeOrder.eta}</span>
              <span className="text-xs text-muted">
                {activeOrder.items.length} items · {formatMoney(activeOrder.total)}
              </span>
            </div>
            <div className="mt-2 text-[12.5px] font-extrabold text-accent-dark">Track order →</div>
          </Link>
        ) : (
          <div className="flex flex-col items-center gap-2 py-1 text-center">
            <PackageSearch size={26} className="text-muted" />
            <span className="text-xs text-muted">
              {isLoggedIn ? "No active orders right now" : "Sign in to track your orders"}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}

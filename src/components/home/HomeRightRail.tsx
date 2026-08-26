"use client";

import Link from "next/link";
import { PackageSearch, Wallet } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useOrders } from "@/context/OrdersContext";
import { useWallet } from "@/context/WalletContext";
import { decorateOrder } from "@/lib/orders";
import { formatMoney } from "@/lib/money";

export function HomeRightRail() {
  const { auth, profile } = useAuth();
  const { wallet } = useWallet();
  const { orders } = useOrders();

  const activeOrder = orders
    .map(decorateOrder)
    .find((o) => !o.cancelled && !o.isDelivered);

  return (
    <aside className="hidden lg:sticky lg:top-24 lg:flex lg:flex-col lg:gap-4">
      <div className="rounded-2xl border border-line bg-white p-5">
        {auth.loggedIn ? (
          <>
            <div className="text-sm font-bold text-muted">Hello,</div>
            <div className="text-lg font-extrabold">{profile.name.split(" ")[0]}</div>
            <Link
              href="/account/wallet"
              className="mt-3 flex items-center justify-between rounded-xl bg-accent-tint px-3.5 py-3"
            >
              <span className="flex items-center gap-2 text-sm font-bold text-accent-dark">
                <Wallet size={16} /> Wallet
              </span>
              <span className="font-extrabold text-accent-dark">{formatMoney(wallet.balance)}</span>
            </Link>
          </>
        ) : (
          <>
            <div className="text-sm font-extrabold">Sign in for faster checkout</div>
            <Link
              href="/auth"
              className="mt-3 block rounded-xl bg-accent py-2.5 text-center text-sm font-extrabold text-white"
            >
              Log in / Sign up
            </Link>
          </>
        )}
      </div>

      <div className="rounded-2xl border border-line bg-white p-5">
        {activeOrder ? (
          <Link href={`/orders/${activeOrder.id}`} className="flex flex-col gap-2">
            <span className="text-xs font-bold text-muted">Track your order</span>
            <span className="text-sm font-extrabold" style={{ color: activeOrder.statusColor }}>
              {activeOrder.status}
            </span>
            <span className="text-xs text-muted">{activeOrder.eta}</span>
          </Link>
        ) : (
          <div className="flex flex-col items-center gap-2 py-2 text-center">
            <PackageSearch size={26} className="text-muted" />
            <span className="text-xs text-muted">No active orders right now</span>
          </div>
        )}
      </div>
    </aside>
  );
}

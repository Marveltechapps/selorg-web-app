"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircle, Phone, User, Wallet } from "lucide-react";
import { RiderAvatar } from "@/components/orders/RiderAvatar";
import { useAuth } from "@/context/AuthContext";
import { useOrders } from "@/context/OrdersContext";
import { useWallet } from "@/context/WalletContext";
import { decorateOrder, isLiveTrackableOrder } from "@/lib/orders";
import { formatMoney } from "@/lib/money";
import { orderService } from "@/services/orderService";
import { brand } from "@/brands";

export function HomeRightRail() {
  const { authReady, auth, profile } = useAuth();
  const { wallet } = useWallet();
  const { activeOrder: contextActiveOrder, orders } = useOrders();

  const isLoggedIn = authReady && auth.loggedIn && Boolean(profile.name.trim());
  const firstName = profile.name.trim().split(" ")[0] || "";

  // Prefer API active order; fall back to first settled in-flight order from the list.
  // Never show unpaid gateway drafts or the empty "Track Your Order" shell.
  const trackOrder =
    (contextActiveOrder && isLiveTrackableOrder(contextActiveOrder)
      ? decorateOrder(contextActiveOrder)
      : null) ??
    orders
      .map(decorateOrder)
      .find((o) => isLiveTrackableOrder(o));

  return (
    <aside className="hidden min-w-0 min-[1221px]:sticky min-[1221px]:top-0 min-[1221px]:flex min-[1221px]:flex-col min-[1221px]:gap-4 min-[1221px]:self-start min-[1221px]:overflow-x-hidden">
      <div
        className="overflow-x-hidden rounded-2xl p-[18px] text-on-accent"
        style={{ background: "linear-gradient(150deg, var(--color-accent), var(--color-accent-hover))" }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-on-accent/20">
            <User size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-extrabold">
              {isLoggedIn ? `Hi, ${firstName}` : "Welcome"}
            </div>
            <div className="truncate text-xs opacity-90">
              {isLoggedIn ? "Great to see you again" : "Sign in for faster checkout"}
            </div>
          </div>
        </div>

        {isLoggedIn ? (
          <Link
            href="/account/wallet"
            className="mt-3.5 flex min-w-0 items-center gap-2.5 rounded-xl bg-on-accent/[.14] px-3.5 py-3 text-left text-on-accent"
          >
            <Wallet size={18} className="shrink-0 text-on-accent" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-extrabold text-on-accent">{`${brand.name} Wallet`}</span>
              <span className="block truncate text-[11.5px] text-on-accent">
                Balance {formatMoney(wallet.balance)}
              </span>
            </span>
            <span className="shrink-0 text-[15px] text-on-accent">›</span>
          </Link>
        ) : null}

        <Link
          href={isLoggedIn ? "/account/profile" : "/auth"}
          className="mt-3 flex h-[42px] items-center justify-center rounded-[11px] bg-white text-sm font-extrabold text-accent-dark"
        >
          {isLoggedIn ? "My Account" : "Sign in"}
        </Link>
      </div>

      {trackOrder ? (
        <div className="overflow-x-hidden rounded-2xl border border-line bg-white p-[18px]">
          <div className="mb-2.5 flex min-w-0 items-center justify-between gap-2">
            <div className="truncate text-[15px] font-extrabold">Track Your Order</div>
            <Link href="/orders" className="shrink-0 text-[12.5px] font-bold text-accent-dark">
              View All
            </Link>
          </div>

          <Link
            href={`/orders/${trackOrder.id}`}
            className="block min-w-0 overflow-x-hidden rounded-xl border border-line p-[13px]"
          >
            <div className="flex min-w-0 items-center justify-between gap-2">
              <span
                className="truncate text-[11.5px] font-extrabold uppercase tracking-wide"
                style={{ color: trackOrder.statusColor }}
              >
                {trackOrder.status}
              </span>
              <span className="max-w-[45%] truncate text-[11.5px] font-semibold text-muted">
                #{trackOrder.id}
              </span>
            </div>
            <div className="my-2 h-[5px] overflow-hidden rounded-full" style={{ background: "#eeefe7" }}>
              <span
                className="block h-[5px] rounded-full"
                style={{
                  background: trackOrder.statusColor,
                  width: `${Math.max(8, Math.min(100, Math.round(((trackOrder.statusIndex + 1) / 5) * 100)))}%`,
                }}
              />
            </div>
            <div className="flex min-w-0 items-center justify-between gap-2">
              <span className="min-w-0 truncate text-[12.5px] font-bold">{trackOrder.eta}</span>
              <span className="shrink-0 text-xs text-muted">
                {trackOrder.items.length} items · {formatMoney(trackOrder.total)}
              </span>
            </div>
            <div className="mt-2 text-[12.5px] font-extrabold text-accent-dark">Track order →</div>
          </Link>
          <PartnerStatus orderId={trackOrder.id} statusIndex={trackOrder.statusIndex} />
        </div>
      ) : null}
    </aside>
  );
}

function PartnerStatus({ orderId, statusIndex }: { orderId: string; statusIndex: number }) {
  const [snapshot, setSnapshot] = useState<{
    orderId: string;
    statusIndex: number;
    partner: { name: string; phone?: string } | null;
  } | null>(null);

  useEffect(() => {
    if (statusIndex < 1) return;
    let cancelled = false;
    void orderService
      .getTracking(orderId)
      .then((tracking) => {
        if (cancelled) return;
        const name = tracking.deliveryPartner?.name?.trim();
        setSnapshot({
          orderId,
          statusIndex,
          partner: name ? { name, phone: tracking.deliveryPartner?.phone || undefined } : null,
        });
      })
      .catch(() => {
        if (!cancelled) setSnapshot({ orderId, statusIndex, partner: null });
      });
    return () => {
      cancelled = true;
    };
  }, [orderId, statusIndex]);

  const current = snapshot?.orderId === orderId && snapshot.statusIndex === statusIndex ? snapshot : null;
  if (statusIndex < 1 || !current) return null;

  if (!current.partner) {
    if (statusIndex >= 3) return null;
    return (
      <div className="mt-3 flex items-center gap-2.5">
        <RiderAvatar pulse size={36} />
        <p className="text-[12.5px] font-extrabold text-[#1f8a45]">Assigning your delivery partner</p>
      </div>
    );
  }

  const href = current.partner.phone ? `tel:${current.partner.phone.replace(/[^\d+]/g, "")}` : "";
  return (
    <div className="mt-3 border-t border-line pt-3">
      <div className="flex items-center gap-2.5">
        <RiderAvatar size={36} />
        <p className="text-[12.5px] font-extrabold text-[#1a1c16]">
          I&apos;m {current.partner.name}, your delivery partner
        </p>
      </div>
      <div className="mt-2 flex gap-2">
        {href ? (
          <a
            href={href}
            className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-[#b7e7c6] px-2.5 text-[12px] font-extrabold text-[#1f8a45]"
          >
            <Phone size={13} /> Call
          </a>
        ) : (
          <span className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-line px-2.5 text-[12px] font-extrabold text-[#9a9c93]">
            <Phone size={13} /> Call
          </span>
        )}
        <Link
          href={`/orders/${orderId}?chat=1`}
          className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-[#b7e7c6] px-2.5 text-[12px] font-extrabold text-[#1f8a45]"
        >
          <MessageCircle size={13} /> Chat
        </Link>
      </div>
    </div>
  );
}

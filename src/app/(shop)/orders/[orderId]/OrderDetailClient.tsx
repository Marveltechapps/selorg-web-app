"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useOrders } from "@/context/OrdersContext";
import { decorateOrder } from "@/lib/orders";
import { formatMoney } from "@/lib/money";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { OrderTimeline } from "@/components/orders/OrderTimeline";
import { LiveTrackingMap } from "@/components/orders/LiveTrackingMap";
import { RiderCard } from "@/components/orders/RiderCard";

export function OrderDetailClient({ orderId }: { orderId: string }) {
  const loggedIn = useRequireAuth();
  const router = useRouter();
  const { getOrder, cancelOrder, reorder, trackProgress, etaSecs, startTracking, resetTracking } =
    useOrders();
  const order = getOrder(orderId);
  const decorated = order ? decorateOrder(order) : null;
  const trackLive = decorated?.status === "Out for delivery";

  useEffect(() => {
    if (trackLive) startTracking(orderId);
    return () => resetTracking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackLive, orderId]);

  if (!loggedIn) return null;

  if (!order || !decorated) {
    return (
      <div className="mx-auto flex max-w-[900px] flex-col items-center gap-4 px-4 py-24 text-center">
        <h1 className="text-xl font-extrabold">Order not found</h1>
        <Link href="/orders">
          <Button>Back to orders</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-6 sm:px-8">
      <button
        onClick={() => router.back()}
        className="mb-4 flex items-center gap-1.5 text-sm font-bold text-muted hover:text-accent-dark"
      >
        <ArrowLeft size={16} /> Back
      </button>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_396px]">
        <div className="order-2 flex flex-col gap-5 lg:order-1">
          <div className="rounded-2xl border border-line bg-white p-5">
            <div className="flex items-center justify-between">
              <h1 className="text-lg font-extrabold">Order #{order.id}</h1>
              <Badge tone={decorated.cancelled ? "warn" : decorated.isDelivered ? "accent" : "star"}>
                {order.status}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted">{order.date} · {order.eta}</p>

            {decorated.cancelled ? (
              <div className="mt-4 rounded-xl border border-[#ffd9cf] bg-[#fff2ef] p-3.5 text-[13.5px] font-bold text-warn">
                This order was cancelled. Any amount paid will be refunded within 3–5 business days.
              </div>
            ) : (
              <div className="mt-5">
                <OrderTimeline steps={decorated.timeline} />
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-line bg-white p-5">
            <h2 className="mb-3 text-sm font-extrabold">Items</h2>
            <div className="flex flex-col gap-3">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-lg"
                    style={{ background: item.bg }}
                  >
                    {item.emoji}
                  </span>
                  <div className="flex-1">
                    <div className="text-sm font-bold">{item.name}</div>
                    <div className="text-xs text-muted">{item.variant} × {item.qty}</div>
                  </div>
                  <span className="text-sm font-extrabold">{formatMoney(item.price * item.qty)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="rounded-2xl border border-line bg-white p-5">
              <h2 className="mb-2 text-sm font-extrabold">Delivery address</h2>
              <span className="text-xs font-extrabold text-accent-dark">{order.addr.type}</span>
              <p className="mt-1 text-sm">{order.addr.name}</p>
              <p className="text-xs text-muted">{order.addr.line}, {order.addr.area}</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-5">
              <h2 className="mb-2 text-sm font-extrabold">Bill details</h2>
              <Row label="Item total" value={formatMoney(order.sub)} />
              {order.discount > 0 ? <Row label="Discount" value={`-${formatMoney(order.discount)}`} /> : null}
              <Row label="Delivery" value={order.delivery === 0 ? "FREE" : formatMoney(order.delivery)} />
              <Row label="Payment" value={order.payment} />
              <div className="mt-2 flex justify-between border-t border-line pt-2 text-sm font-extrabold">
                <span>Total</span>
                <span>{formatMoney(order.total)}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={() => reorder(order.id)} className="flex-1">
              Reorder
            </Button>
            {decorated.canCancel ? (
              <Button variant="danger" onClick={() => cancelOrder(order.id)} className="flex-1">
                Cancel order
              </Button>
            ) : null}
          </div>
        </div>

        {trackLive ? (
          <div className="order-1 flex flex-col gap-4 lg:sticky lg:top-24 lg:order-2 lg:self-start">
            <LiveTrackingMap progress={trackProgress} etaSecs={etaSecs} />
            <RiderCard />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

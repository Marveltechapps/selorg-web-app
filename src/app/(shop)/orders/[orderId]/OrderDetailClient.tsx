"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, MapPin, Receipt } from "lucide-react";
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
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-9 pt-[18px] sm:px-8">
      <div className="mb-5 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          aria-label="Back"
          className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[11px] border border-line bg-white"
        >
          <ArrowLeft size={17} />
        </button>
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.6px]">Order #{order.id}</h1>
          <div className="text-[12.5px] text-muted">Placed on {order.date}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 min-[1081px]:grid-cols-[minmax(0,1fr)_396px]">
        {/* odSide: status/timeline + live tracking + rider */}
        <div className="order-1 flex min-w-0 flex-col gap-3.5 min-[1081px]:sticky min-[1081px]:top-24 min-[1081px]:order-2">
          <div className="rounded-2xl border border-line bg-white p-[22px]">
            <div className="mb-5 flex items-center justify-between">
              <Badge tone={decorated.cancelled ? "warn" : decorated.isDelivered ? "accent" : "star"}>
                {order.status}
              </Badge>
              {!decorated.cancelled ? (
                <span className="text-[13px] font-bold text-accent-dark">{order.eta}</span>
              ) : null}
            </div>

            {decorated.cancelled ? (
              <div className="rounded-xl border border-[#ffd9cf] bg-[#fff2ef] p-3.5 text-[13.5px] font-bold text-warn">
                This order was cancelled. Any amount paid will be refunded within 3–5 business days.
              </div>
            ) : (
              <OrderTimeline steps={decorated.timeline} />
            )}
          </div>

          {trackLive ? (
            <>
              <LiveTrackingMap progress={trackProgress} etaSecs={etaSecs} />
              <RiderCard />
            </>
          ) : null}
        </div>

        {/* odMain: items, address/bill, actions */}
        <div className="order-2 flex min-w-0 flex-col gap-3.5 min-[1081px]:order-1">
          <div className="rounded-2xl border border-line bg-white p-[22px]">
            <h2 className="mb-3.5 text-[15px] font-extrabold">Items ({order.items.length})</h2>
            <div className="flex flex-col">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center gap-3 border-b border-line py-2.5">
                  <span
                    className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-[11px] bg-[#f6f6f0] text-xl"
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

          <div className="grid grid-cols-1 gap-3.5 min-[600px]:grid-cols-2">
            <div className="rounded-2xl border border-line bg-white p-5">
              <h2 className="mb-3 flex items-center gap-1.5 text-sm font-extrabold">
                <MapPin size={15} className="text-accent-dark" /> Delivery address
              </h2>
              <p className="text-[13.5px] font-bold">{order.addr.name} · {order.addr.type}</p>
              <p className="mt-1 text-[13px] text-[#4a4d43]">{order.addr.line}, {order.addr.area}</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-5">
              <h2 className="mb-3 flex items-center gap-1.5 text-sm font-extrabold">
                <Receipt size={15} className="text-accent-dark" /> Bill details
              </h2>
              <Row label="Subtotal" value={formatMoney(order.sub)} />
              {order.discount > 0 ? (
                <Row label="Discount" value={`– ${formatMoney(order.discount)}`} emphasis />
              ) : null}
              <Row label="Delivery" value={order.delivery === 0 ? "FREE" : formatMoney(order.delivery)} emphasis />
              <Row label="Payment" value={order.payment} />
              <div className="my-2.5 border-t border-dashed border-line" />
              <div className="flex justify-between text-base font-extrabold">
                <span>Total</span>
                <span>{formatMoney(order.total)}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button onClick={() => reorder(order.id)} className="flex-1">
              Reorder items
            </Button>
            {decorated.canCancel ? (
              <Button variant="danger" onClick={() => cancelOrder(order.id)} className="flex-1">
                Cancel order
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, emphasis }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <div className="mb-1.5 flex justify-between text-[13px]">
      <span className="text-muted">{label}</span>
      <span className={emphasis ? "font-bold text-accent-dark" : "font-semibold"}>{value}</span>
    </div>
  );
}

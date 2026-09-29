"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Download, MapPin, Receipt, ShieldCheck, Thermometer } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useOrders } from "@/context/OrdersContext";
import { decorateOrder, formatOrderRef } from "@/lib/orders";
import { formatMoney } from "@/lib/money";
import { productDisplayName } from "@/lib/products";
import { orderService } from "@/services/orderService";
import { getSocket, reconnectSocket } from "@/services/socket";
import { useSocketLinkState } from "@/hooks/useSocketLinkState";
import { downloadCustomerInvoicePdf } from "@/lib/invoiceHtml";
import { Button } from "@/components/ui/Button";
import { DeliveryChatPanel } from "@/components/orders/DeliveryChatPanel";
import { DeliveryPartnerBar, isAssignedPartner } from "@/components/orders/DeliveryPartnerBar";
import { HappyDeliveryScreen } from "@/components/orders/HappyDeliveryScreen";
import { OrderDetailPageSkeleton } from "@/components/ui/page-skeletons";
import { useUI } from "@/context/UIContext";

const GoogleDeliveryMap = dynamic(
  () => import("@/components/orders/GoogleDeliveryMap").then((mod) => mod.GoogleDeliveryMap),
  { ssr: false },
);

function arrivalPill(eta: string, status: string) {
  const minutes = eta.match(/(\d+)\s*min/i);
  const mins = minutes ? Number(minutes[1]) : null;
  const delayed = status === "On the way" && mins === 0;
  if (delayed) return { text: "Slightly delayed, arriving soon", delayed: true };
  if (mins != null) {
    return { text: `Arriving in ${mins} ${mins === 1 ? "minute" : "minutes"}`, delayed: false };
  }
  const cleaned = eta.replace(/^arriving in\s+/i, "").trim();
  return { text: cleaned || "Arriving soon", delayed: /delay/i.test(eta) };
}

function trackHeadline(status: string, assigned: boolean) {
  if (status === "On the way") return "Order is on the way";
  if (status === "Rider Picked") return "Rider picked up your order";
  if (status === "Order Confirmed" && !assigned) return "Assigning a delivery partner";
  if (status === "Order Confirmed") return "Order confirmed";
  if (status === "Order Placed") return "Order placed";
  if (status === "Delivered") return "Order delivered";
  return "Tracking your order";
}

export function OrderDetailClient({ orderId }: { orderId: string }) {
  const loggedIn = useRequireAuth();
  const router = useRouter();
  const { showToast, openModal } = useUI();
  const {
    getOrder,
    fetchOrderById,
    orderDetailLoading,
    reorder,
    rateOrder,
    trackProgress,
    riderInfo,
    trackingMap,
    startTracking,
    resetTracking,
  } = useOrders();
  const order = getOrder(orderId);
  const decorated = order ? decorateOrder(order) : null;
  const [rating, setRating] = useState(0);
  const [ratingComment, setRatingComment] = useState("");
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const chatFromQuery = useRef(false);
  const openChat = useSearchParams().get("chat") === "1";
  const socketLink = useSocketLinkState();
  const partner = isAssignedPartner(riderInfo) ? riderInfo : null;

  useEffect(() => {
    if (chatFromQuery.current || !openChat || !partner) return;
    chatFromQuery.current = true;
    setChatOpen(true);
  }, [openChat, partner]);

  useEffect(() => {
    if (loggedIn) void fetchOrderById(orderId);
  }, [fetchOrderById, loggedIn, orderId]);

  // Live status via Socket.IO — the moment picker/rider transitions the order
  // we refetch instead of waiting for a poll cycle. Subscribes only while
  // the tab/screen is mounted.
  useEffect(() => {
    if (!loggedIn) return;
    const socket = getSocket();
    if (!socket) return;
    socket.emit("subscribe:order", orderId);
    const onStatus = () => {
      void fetchOrderById(orderId);
    };
    const events = [
      "order.confirmed",
      "order.picking_started",
      "order.handed_over",
      "order.rider_accepted",
      "order.out_for_delivery",
      "order.delivered",
      "order.cancelled",
    ];
    events.forEach((event) => socket.on(event, onStatus));
    return () => {
      events.forEach((event) => socket.off(event, onStatus));
    };
  }, [loggedIn, orderId, fetchOrderById]);

  useEffect(() => {
    if (!loggedIn) return;
    startTracking(orderId);
    return () => resetTracking();
  }, [loggedIn, orderId, startTracking, resetTracking]);

  const downloadInvoice = async () => {
    setInvoiceLoading(true);
    try {
      const invoice = await orderService.getInvoice(orderId);
      await downloadCustomerInvoicePdf(invoice, {
        customerName: order?.addr.name,
        deliveryNote:
          decorated?.isDelivered
            ? "Delivered to customer address"
            : decorated?.cancelled
              ? "Order cancelled"
              : order?.status
                ? `Status: ${order.status}`
                : "Delivered to customer address",
      });
    } catch {
      showToast("Could not download invoice");
    } finally {
      setInvoiceLoading(false);
    }
  };

  const submitRating = async () => {
    if (rating < 1) {
      showToast("Please select a rating");
      return;
    }
    setRatingSubmitting(true);
    try {
      await rateOrder(orderId, rating, ratingComment || undefined);
      setRating(0);
      setRatingComment("");
    } catch {
      showToast("Could not submit rating");
    } finally {
      setRatingSubmitting(false);
    }
  };

  if (!loggedIn) return null;

  if (orderDetailLoading && !order) {
    return <OrderDetailPageSkeleton />;
  }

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

  const destination =
    trackingMap.destination ??
    (order.addr.latitude != null && order.addr.longitude != null
      ? { latitude: order.addr.latitude, longitude: order.addr.longitude }
      : null);
  const riderPoint =
    riderInfo?.latitude != null && riderInfo.longitude != null
      ? { latitude: riderInfo.latitude, longitude: riderInfo.longitude }
      : null;
  const addressQuery = [order.addr.line, order.addr.area].filter(Boolean).join(", ");

  return (
    <div className="wrap max-w-[1240px] pb-9 pt-[18px]">
      <div className="mb-5 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          aria-label="Back"
          className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[11px] border border-line bg-white"
        >
          <ArrowLeft size={17} />
        </button>
        <div>
          <h1 className="font-sans text-2xl font-extrabold tracking-[-0.6px]">
            Order {formatOrderRef(order)}
          </h1>
          <div className="text-[12.5px] text-muted">Placed on {order.date}</div>
          {socketLink === "reconnecting" ? (
            <button
              type="button"
              onClick={() => reconnectSocket()}
              className="mt-1 text-left text-[12.5px] font-bold text-warn"
            >
              Live updates paused. Reconnecting… tap to retry
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 min-[1081px]:grid-cols-[minmax(0,1fr)_minmax(380px,440px)]">
        <div className="order-2 flex min-w-0 flex-col gap-3.5 min-[1081px]:order-1">
          <section className="rounded-2xl border border-line bg-white p-[22px]">
            <h2 className="mb-3.5 text-[15px] font-extrabold">Order details</h2>
            <div className="flex flex-col">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0">
                  <span
                    className="relative flex h-[50px] w-[50px] shrink-0 items-center justify-center overflow-hidden rounded-[11px] bg-[#f6f6f0] text-xl"
                    style={item.photo ? undefined : { background: item.bg }}
                  >
                    {item.photo ? (
                      <Image src={item.photo} alt={productDisplayName(item.name)} fill sizes="50px" className="object-cover" />
                    ) : (
                      item.emoji
                    )}
                  </span>
                  <div className="flex-1">
                    <div className="text-sm font-bold">{productDisplayName(item.name)}</div>
                    <div className="text-xs text-muted">{item.variant} × {item.qty}</div>
                  </div>
                  <span className="text-sm font-extrabold">{formatMoney(item.price * item.qty)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="mb-3 flex items-center gap-[7px] text-sm font-extrabold">
              <MapPin size={15} className="text-accent-dark" /> Address
            </h2>
            <p className="text-[13.5px] font-bold">{order.addr.name} · {order.addr.type}</p>
            <p className="mt-1 text-[13px] text-[#4a4d43]">{addressQuery}</p>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="mb-3 flex items-center gap-[7px] text-sm font-extrabold">
              <Receipt size={15} className="text-accent-dark" /> Summary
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
          </section>

          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() =>
                void reorder(order.id).then((ok) => {
                  if (ok) router.push("/checkout");
                })
              }
              className="flex-1"
            >
              Reorder items
            </Button>
            <Button
              variant="outline"
              onClick={() => void downloadInvoice()}
              disabled={invoiceLoading}
              className="flex-1"
            >
              <Download size={16} className="mr-1.5 inline" />
              {invoiceLoading ? "Downloading…" : "Download invoice"}
            </Button>
            {decorated.canCancel ? (
              <Button
                variant="danger"
                onClick={() => openModal({ type: "cancelOrder", orderId: order.id })}
                className="flex-1"
              >
                Cancel order
              </Button>
            ) : null}
          </div>
        </div>

        <div className="order-1 flex min-w-0 flex-col gap-3.5 min-[1081px]:sticky min-[1081px]:top-4 min-[1081px]:order-2">
          {chatOpen && partner ? (
            <section className="overflow-hidden rounded-2xl border border-line bg-white">
              <DeliveryChatPanel
                orderId={order.id}
                partnerName={partner.name}
                phone={partner.phone}
                onBack={() => setChatOpen(false)}
              />
            </section>
          ) : (
            <section className="overflow-hidden rounded-[22px] bg-white shadow-[0_10px_32px_-18px_rgba(20,24,16,0.35)]">
              {!decorated.cancelled && !decorated.isDelivered ? (
                <TrackHeader
                  storeName={trackingMap.store?.name || "Selorg store"}
                  area={order.addr.area || "Your address"}
                  headline={trackHeadline(order.status, Boolean(partner))}
                  pill={arrivalPill(order.eta, order.status)}
                />
              ) : null}
              <div className="relative z-0 h-[min(52vh,460px)] min-h-[300px] overflow-hidden bg-[#e8eef2]">
                <GoogleDeliveryMap
                  destination={destination}
                  store={trackingMap.store}
                  rider={riderPoint}
                  query={addressQuery}
                  progress={decorated.isDelivered ? 1 : trackProgress}
                />
              </div>
              {decorated.cancelled ? (
                <div className="p-4 text-[13.5px] font-bold text-warn">
                  This order was cancelled. Any amount paid will be refunded within 3–5 business days.
                </div>
              ) : (
                <div className="relative z-10 -mt-4 flex flex-col gap-2.5 px-3 pb-4">
                  <DeliveryPartnerBar
                    rider={riderInfo}
                    statusIndex={order.statusIndex}
                    cancelled={decorated.cancelled}
                    delivered={decorated.isDelivered}
                    onChat={() => setChatOpen(true)}
                  />
                  {arrivalPill(order.eta, order.status).delayed ? (
                    <div className="rounded-xl bg-[#fff1e4] px-3.5 py-3 text-[13px] font-semibold leading-snug text-[#c05621]">
                      We&apos;re sorry, it&apos;s taking us longer than planned to deliver your order.
                    </div>
                  ) : null}
                  {order.statusIndex >= 2 && !decorated.isDelivered ? (
                    <div className="flex items-center gap-2.5 px-1 text-[13px] text-[#3a3d36]">
                      <Thermometer size={16} className="shrink-0 text-[#e07a3d]" />
                      <span>I sanitised my hands before picking up your order</span>
                    </div>
                  ) : null}
                  {!decorated.isDelivered ? <SafetyNote /> : null}
                </div>
              )}
            </section>
          )}

          {decorated.isDelivered ? (
            <HappyDeliveryScreen
              order={decorated}
              rating={rating}
              comment={ratingComment}
              submitting={ratingSubmitting}
              onRating={setRating}
              onComment={setRatingComment}
              onSubmit={() => void submitRating()}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function TrackHeader({
  storeName,
  area,
  headline,
  pill,
}: {
  storeName: string;
  area: string;
  headline: string;
  pill: { text: string; delayed: boolean };
}) {
  return (
    <div className="bg-gradient-to-b from-[#1ea04c] to-[#168a3e] px-4 pb-5 pt-4 text-center text-white">
      <div className="text-[13px] font-semibold text-white/85">{storeName}</div>
      <div className="text-[15px] font-extrabold">{area}</div>
      <h2 className="mt-3 font-sans text-[26px] font-extrabold leading-tight tracking-[-0.4px] sm:text-[30px]">
        {headline}
      </h2>
      <div className="mx-auto mt-3 inline-flex max-w-full rounded-full bg-white/20 px-3.5 py-1.5 text-[13px] font-semibold">
        {pill.text}
      </div>
    </div>
  );
}

function SafetyNote() {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#cde8d4] bg-[#f3fbf5] px-3.5 py-2.5">
      <span className="flex min-w-0 items-center gap-2 text-[13px] font-bold text-[#1f8a45]">
        <ShieldCheck size={16} className="shrink-0" />
        Helping delivery partners stay safe
      </span>
      <a href="/policies" className="shrink-0 text-[13px] font-extrabold text-[#1f8a45] underline-offset-2 hover:underline">
        Know more
      </a>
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

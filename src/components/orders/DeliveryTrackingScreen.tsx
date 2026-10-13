"use client";

import { useState } from "react";
import { MapPin, Package, Receipt } from "lucide-react";
import { LiveTrackingMap } from "@/components/orders/LiveTrackingMap";
import { DeliveryChatPanel } from "@/components/orders/DeliveryChatPanel";
import { DeliveryPartnerBar, isAssignedPartner } from "@/components/orders/DeliveryPartnerBar";
import { formatOrderRef } from "@/lib/orders";
import { cn } from "@/lib/cn";
import type { RiderInfo } from "@/context/OrdersContext";
import type { DecoratedOrder } from "@/types";

const STEP_COPY: Record<string, string> = {
  "Order Placed": "We received your order.",
  "Order Confirmed": "The store confirmed your order. We're assigning a delivery partner.",
  "Rider Picked": "Your delivery partner picked up the order.",
  "On the way": "Your order is on the way to you.",
  Delivered: "Handed over at your address.",
};

const HEADLINE: Record<string, string> = {
  "Order Placed": "Order placed",
  "Order Confirmed": "Order confirmed",
  "Rider Picked": "Rider picked up your order",
  "On the way": "On the way",
};

/** Map progress floor for each status, so the rider moves before live GPS exists. */
const STATUS_PROGRESS = [0.08, 0.24, 0.46, 0.7, 1];

export function DeliveryTrackingScreen({
  order,
  progress,
  etaSecs,
  rider,
}: {
  order: DecoratedOrder;
  progress: number;
  etaSecs: number;
  rider: RiderInfo | null;
}) {
  const [chatOpen, setChatOpen] = useState(false);
  const floor = STATUS_PROGRESS[order.statusIndex] ?? 0.08;
  const routeProgress = order.statusIndex >= 3 ? Math.max(floor, progress) : floor;
  const headline = HEADLINE[order.status] ?? "Tracking your order";
  const address = [order.addr.line, order.addr.area].filter(Boolean).join(", ");
  const awaitingPayment = order.paymentStatus === "pending" || order.paymentStatus === "failed";
  const partner = isAssignedPartner(rider) ? rider : null;

  if (chatOpen && partner) {
    return (
      <div className="overflow-hidden rounded-app border border-line bg-white">
        <DeliveryChatPanel
          orderId={order.id}
          partnerName={partner.name}
          phone={partner.phone}
          onBack={() => setChatOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      <div className="overflow-hidden rounded-app border border-line bg-white">
        <div className="bg-gradient-to-br from-accent-tint to-white px-[22px] py-5">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-accent-dark">
            Delivery tracking
          </p>
          <h2 className="mt-1 font-sans text-[22px] font-extrabold tracking-[-0.4px]">{headline}</h2>
          <p className="mt-1 text-[13px] text-muted">
            {awaitingPayment
              ? "We'll start packing as soon as payment is confirmed."
              : order.eta || "We'll keep this updated until it reaches you."}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-px bg-line">
          <Detail icon={Package} label="Order" value={formatOrderRef(order)} />
          <Detail icon={Receipt} label="Payment" value={order.payment} />
          <Detail icon={MapPin} label="Delivering to" value={address || order.addr.type} wide />
        </div>
      </div>

      <LiveTrackingMap
        progress={routeProgress}
        etaSecs={order.statusIndex >= 3 ? etaSecs : 0}
        riderLat={rider?.latitude}
        riderLng={rider?.longitude}
      />

      <div className="rounded-app border border-line bg-white px-[22px] py-4">
        <h3 className="mb-1 text-sm font-extrabold">Trip details</h3>
        <ol className="mt-2">
          {order.timeline.map((step, index) => {
            const reached = step.done;
            const current = step.active;
            return (
              <li key={step.label} className="relative flex gap-3 pb-4 last:pb-0">
                {index < order.timeline.length - 1 ? (
                  <span
                    className={cn(
                      "absolute left-[7px] top-4 h-[calc(100%-4px)] w-0.5",
                      reached && !current ? "bg-accent" : "bg-line",
                    )}
                  />
                ) : null}
                <span
                  className={cn(
                    "relative z-[1] mt-0.5 h-4 w-4 shrink-0 rounded-full border-2",
                    reached ? "border-accent bg-accent" : "border-line bg-white",
                    current && "ring-4 ring-accent/25",
                  )}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className={cn("text-[13.5px] font-extrabold", reached ? "text-ink" : "text-[#9a9c93]")}>
                      {step.label}
                    </span>
                    {step.at ? (
                      <span className="text-[11px] font-semibold text-muted">
                        {new Date(step.at).toLocaleTimeString("en-IN", {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                    ) : current ? (
                      <span className="text-[11px] font-bold text-accent-dark">Now</span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{STEP_COPY[step.label]}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="overflow-hidden rounded-app border border-line bg-white pt-3">
        <DeliveryPartnerBar
          rider={rider}
          statusIndex={order.statusIndex}
          cancelled={order.cancelled}
          delivered={order.isDelivered}
          onChat={() => setChatOpen(true)}
        />
      </div>
    </div>
  );
}

function Detail({
  icon: Icon,
  label,
  value,
  wide,
}: {
  icon: typeof MapPin;
  label: string;
  value: string;
  wide?: boolean;
}) {
  return (
    <div className={cn("flex items-start gap-2.5 bg-white px-4 py-3", wide && "col-span-2")}>
      <Icon size={15} className="mt-0.5 shrink-0 text-accent-dark" />
      <div className="min-w-0">
        <div className="text-[10.5px] font-bold uppercase tracking-wide text-muted">{label}</div>
        <div className="truncate text-[13px] font-extrabold">{value}</div>
      </div>
    </div>
  );
}

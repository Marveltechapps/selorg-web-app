"use client";

import { MessageCircle, Phone } from "lucide-react";
import type { RiderInfo } from "@/context/OrdersContext";

function telHref(phone: string) {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}

export function isAssignedPartner(rider: RiderInfo | null | undefined): rider is RiderInfo {
  return Boolean(rider?.assigned && rider.name?.trim());
}

const actionClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-[#b7e7c6] bg-white px-3 text-[12.5px] font-extrabold text-[#1f8a45] disabled:cursor-not-allowed disabled:border-line disabled:text-[#9a9c93]";

export function DeliveryPartnerBar({
  statusIndex,
  cancelled,
  delivered,
  rider,
  onChat,
}: {
  statusIndex: number;
  cancelled: boolean;
  delivered: boolean;
  rider: RiderInfo | null;
  onChat: () => void;
}) {
  if (cancelled) return null;
  const assigned = isAssignedPartner(rider);
  const awaitingPartner = !delivered && statusIndex >= 1 && !assigned;
  if (!awaitingPartner && !assigned) return null;

  if (!assigned || !rider) {
    return (
      <div className="mx-3 mb-4 flex items-center gap-3 rounded-xl bg-[#f4f8ee] px-3.5 py-3 sm:mx-4">
        <span className="relative flex h-9 w-9 shrink-0 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-[#3dbe6a]/30" />
          <span className="relative h-2.5 w-2.5 rounded-full bg-[#1f8a45]" />
        </span>
        <div className="min-w-0">
          <div className="text-[13.5px] font-extrabold text-[#1a1c16]">Assigning the delivery partner</div>
          <div className="mt-0.5 text-[12px] text-muted">This updates as soon as a partner accepts your order.</div>
        </div>
      </div>
    );
  }

  const phone = rider.phone?.trim() ?? "";
  const href = phone ? telHref(phone) : "";

  return (
    <div className="mx-3 mb-4 rounded-xl border border-line px-3.5 py-3 sm:mx-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e8f8ee] text-sm font-extrabold text-[#1f8a45]">
          {rider.initial || rider.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[13.5px] font-extrabold leading-snug text-[#1a1c16]">
            Your delivery partner is {rider.name}
          </div>
          <div className="mt-0.5 truncate text-[12px] text-muted">
            {[rider.vehicle, rider.rating != null ? `★ ${rider.rating}` : ""].filter(Boolean).join(" · ") ||
              "Call or chat if you need to share a landmark"}
          </div>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        {href ? (
          <a href={href} className={actionClass}>
            <Phone size={14} /> Call
          </a>
        ) : (
          <button type="button" disabled className={actionClass} title="Phone number isn't available yet">
            <Phone size={14} /> Call
          </button>
        )}
        <button type="button" onClick={onChat} className={actionClass}>
          <MessageCircle size={14} /> Chat
        </button>
      </div>
    </div>
  );
}

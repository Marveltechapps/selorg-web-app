"use client";

import { Phone } from "lucide-react";
import { RiderAvatar } from "@/components/orders/RiderAvatar";
import type { RiderInfo } from "@/context/OrdersContext";

function telHref(phone: string) {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}

export function isAssignedPartner(rider: RiderInfo | null | undefined): rider is RiderInfo {
  return Boolean(rider?.assigned && rider.name?.trim());
}

const callClass =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#1f9d4a] text-[#1f9d4a]";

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
      <div className="flex items-center gap-3 rounded-2xl border border-[#eceee8] bg-white px-3.5 py-3 shadow-[0_8px_24px_-16px_rgba(20,24,16,0.45)]">
        <RiderAvatar pulse size={52} />
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-extrabold leading-snug text-[#1a1c16]">
            Assigning your delivery partner
          </div>
          <div className="mt-0.5 text-[12.5px] leading-snug text-muted">
            Their name shows here as soon as a partner accepts.
          </div>
        </div>
      </div>
    );
  }

  const phone = rider.phone?.trim() ?? "";
  const href = phone ? telHref(phone) : "";

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[#eceee8] bg-white px-3.5 py-3 shadow-[0_8px_24px_-16px_rgba(20,24,16,0.45)]">
      <RiderAvatar size={52} />
      <button type="button" onClick={onChat} className="min-w-0 flex-1 text-left">
        <div className="text-[15px] font-extrabold leading-snug text-[#1a1c16]">
          I&apos;m {rider.name}, your delivery partner
        </div>
        <div className="mt-0.5 text-[12.5px] text-muted">Tap to chat</div>
      </button>
      {href ? (
        <a href={href} aria-label={`Call ${rider.name}`} className={callClass}>
          <Phone size={18} />
        </a>
      ) : (
        <span className={`${callClass} border-line text-[#c5c8be]`} title="Phone number isn't available yet">
          <Phone size={18} />
        </span>
      )}
    </div>
  );
}

import { MessageCircle, Phone } from "lucide-react";
import { RIDER_PROFILE } from "@/lib/constants";

export function RiderCard() {
  return (
    <div className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-line bg-white p-4">
      <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-accent-tint text-base font-extrabold text-accent-dark">
        {RIDER_PROFILE.initial}
      </span>
      <div className="min-w-[130px] flex-1">
        <div className="flex items-center gap-1.5 text-sm font-extrabold">
          {RIDER_PROFILE.name}
          <span className="text-[11.5px] font-bold text-muted">★ {RIDER_PROFILE.rating}</span>
        </div>
        <div className="mt-0.5 text-xs text-muted">{RIDER_PROFILE.vehicle}</div>
      </div>
      <a
        href={`tel:${RIDER_PROFILE.phone}`}
        className="flex items-center gap-1.5 rounded-[11px] border-[1.5px] border-line px-4 py-2.5 text-[12.5px] font-bold text-accent-dark"
      >
        <Phone size={14} /> Call rider
      </a>
      <button className="flex items-center gap-1.5 rounded-[11px] border-[1.5px] border-line px-4 py-2.5 text-[12.5px] font-bold text-accent-dark">
        <MessageCircle size={14} /> Chat
      </button>
    </div>
  );
}

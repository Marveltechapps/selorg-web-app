import { MessageCircle, Phone } from "lucide-react";
import { RIDER_PROFILE } from "@/lib/constants";

export function RiderCard() {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-tint text-base font-extrabold text-accent-dark">
        {RIDER_PROFILE.initial}
      </span>
      <div className="flex-1">
        <div className="text-sm font-extrabold">{RIDER_PROFILE.name}</div>
        <div className="text-xs text-muted">{RIDER_PROFILE.vehicle} · ★ {RIDER_PROFILE.rating}</div>
      </div>
      <div className="flex gap-2">
        <a
          href={`tel:${RIDER_PROFILE.phone}`}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-tint text-accent-dark"
          aria-label="Call rider"
        >
          <Phone size={15} />
        </a>
        <button
          className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-tint text-accent-dark"
          aria-label="Chat with rider"
        >
          <MessageCircle size={15} />
        </button>
      </div>
    </div>
  );
}

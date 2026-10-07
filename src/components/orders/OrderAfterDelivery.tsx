"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { refundService } from "@/services/refundService";
import { useUI } from "@/context/UIContext";
import { Button } from "@/components/ui/Button";
import type { Order } from "@/types";

const REFUND_REASONS = [
  { value: "item_damaged", label: "Item damaged" },
  { value: "expired", label: "Expired or spoiled" },
  { value: "late_delivery", label: "Late delivery" },
  { value: "wrong_item", label: "Wrong item" },
  { value: "other", label: "Something else" },
] as const;

export function OrderAfterDelivery({
  order,
  onRate,
  onChanged,
}: {
  order: Order;
  onRate: (rating: number, comment?: string) => Promise<void>;
  onChanged?: () => void;
}) {
  const { showToast } = useUI();
  const [rating, setRating] = useState(order.ratingScore ?? 0);
  const [comment, setComment] = useState(order.ratingComment ?? "");
  const [saving, setSaving] = useState(false);
  const [reason, setReason] = useState<(typeof REFUND_REASONS)[number]["value"]>("item_damaged");
  const [details, setDetails] = useState("");
  const [requesting, setRequesting] = useState(false);
  const alreadyRated = typeof order.ratingScore === "number" && order.ratingScore > 0;
  const refundOpen = !order.refundStatus || order.refundStatus === "none";

  const submitRating = async () => {
    if (rating < 1) {
      showToast("Select a star rating");
      return;
    }
    setSaving(true);
    try {
      await onRate(rating, comment.trim() || undefined);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save your rating");
    } finally {
      setSaving(false);
    }
  };

  const submitRefund = async () => {
    if (details.trim().length < 8) {
      showToast("Add a short description of the issue");
      return;
    }
    setRequesting(true);
    try {
      await refundService.request({
        orderId: order.id,
        reasonCode: reason,
        reasonText: details.trim(),
      });
      showToast("Refund request sent");
      setDetails("");
      onChanged?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not request a refund");
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      <section className="rounded-2xl border border-line bg-white p-5">
        <h2 className="mb-3 text-sm font-extrabold">Rate this delivery</h2>
        {alreadyRated ? (
          <p className="text-[13px] text-[#4a4d43]">
            You rated this order ★ {order.ratingScore}
            {order.ratingComment ? ` — ${order.ratingComment}` : ""}
          </p>
        ) : (
          <>
            <div className="mb-3 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} star${n === 1 ? "" : "s"}`}
                  onClick={() => setRating(n)}
                  className={n <= rating ? "text-warn" : "text-line"}
                >
                  <Star size={22} fill={n <= rating ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
            <textarea
              value={comment}
              maxLength={500}
              onChange={(e) => setComment(e.target.value.slice(0, 500))}
              placeholder="How was the delivery?"
              rows={2}
              className="mb-3 w-full rounded-xl border border-line px-3 py-2.5 text-sm outline-none focus:border-accent"
            />
            <Button size="sm" disabled={saving || rating < 1} onClick={() => void submitRating()}>
              {saving ? "Saving…" : "Submit rating"}
            </Button>
          </>
        )}
      </section>

      {refundOpen ? (
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="mb-3 text-sm font-extrabold">Request a refund</h2>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value as (typeof REFUND_REASONS)[number]["value"])}
            className="mb-3 h-11 w-full rounded-xl border border-line px-3 text-sm font-semibold outline-none focus:border-accent"
          >
            {REFUND_REASONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <textarea
            value={details}
            maxLength={500}
            onChange={(e) => setDetails(e.target.value.slice(0, 500))}
            placeholder="What went wrong?"
            rows={2}
            className="mb-3 w-full rounded-xl border border-line px-3 py-2.5 text-sm outline-none focus:border-accent"
          />
          <Button size="sm" variant="outline" disabled={requesting} onClick={() => void submitRefund()}>
            {requesting ? "Sending…" : "Request refund"}
          </Button>
        </section>
      ) : (
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-sm font-extrabold">Refund</h2>
          <p className="mt-2 text-[13px] capitalize text-[#4a4d43]">Status: {order.refundStatus}</p>
        </section>
      )}
    </div>
  );
}

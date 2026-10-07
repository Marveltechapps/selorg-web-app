"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { productService } from "@/services/productService";
import { getToken } from "@/services/session";
import { useUI } from "@/context/UIContext";
import { Button } from "@/components/ui/Button";

interface ReviewRow {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: string;
}

export function ProductReviews({ productId }: { productId: string }) {
  const { showToast } = useUI();
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [average, setAverage] = useState<number | null>(null);
  const [count, setCount] = useState(0);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void productService.getReviews(productId).then((result) => {
      if (cancelled) return;
      setReviews(result.reviews ?? []);
      setAverage(typeof result.rating === "number" ? result.rating : null);
      setCount(result.ratingCount ?? result.reviews?.length ?? 0);
    }).catch(() => {
      /* empty until the first review */
    });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  const submit = async () => {
    if (!getToken()) {
      showToast("Sign in to review this product");
      return;
    }
    if (rating < 1) {
      showToast("Select a star rating");
      return;
    }
    setSending(true);
    try {
      const result = await productService.createReview(productId, {
        rating,
        comment: comment.trim() || undefined,
      });
      const data = result as {
        rating?: number | null;
        ratingCount?: number;
        reviews?: ReviewRow[];
      };
      setReviews(data.reviews ?? []);
      setAverage(typeof data.rating === "number" ? data.rating : null);
      setCount(data.ratingCount ?? data.reviews?.length ?? 0);
      setComment("");
      showToast("Thanks for your review");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save your review");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mt-8 min-w-0 rounded-2xl border border-line bg-white p-5 sm:mt-[30px]">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 className="font-sans text-[20px] font-extrabold tracking-[-0.6px] sm:text-[22px]">
          Customer reviews
        </h2>
        {average != null ? (
          <p className="text-sm font-extrabold text-accent-dark">
            ★ {average.toFixed(1)} · {count}
          </p>
        ) : (
          <p className="text-sm text-muted">No reviews yet</p>
        )}
      </div>

      <div className="mb-4 flex items-center gap-1">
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
        maxLength={1000}
        onChange={(e) => setComment(e.target.value.slice(0, 1000))}
        placeholder="How was this product? You can review it after delivery."
        rows={3}
        className="mb-3 w-full rounded-xl border border-line px-3 py-2.5 text-sm outline-none focus:border-accent"
      />
      <Button size="sm" disabled={sending || rating < 1} onClick={() => void submit()}>
        {sending ? "Saving…" : "Submit review"}
      </Button>

      {reviews.length > 0 ? (
        <div className="mt-5 flex flex-col divide-y divide-line">
          {reviews.map((review) => (
            <div key={review.id} className="py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold">{review.authorName}</span>
                <span className="text-xs font-bold text-warn">★ {review.rating}</span>
              </div>
              {review.comment ? (
                <p className="mt-1 text-[13px] leading-relaxed text-[#4a4d43]">{review.comment}</p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

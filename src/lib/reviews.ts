import type { ReviewSummary } from "@/types";
import { REVIEW_POOL, REVIEW_STAR_DISTRIBUTION } from "./data/seed";

/** Mirrors source's synthetic per-product review generator, seeded by numeric product id suffix. */
export function getReviewSummary(productId: string): ReviewSummary {
  const seed = parseInt(productId.slice(1), 10) || 1;
  const count = 40 + ((seed * 17) % 260);

  const distribution = REVIEW_STAR_DISTRIBUTION.map((pct, i) => ({
    stars: 5 - i,
    pct,
  }));

  const average =
    distribution.reduce((s, d) => s + d.stars * d.pct, 0) / 100;

  const reviews = [0, 1, 2].map((k) => REVIEW_POOL[(seed + k) % REVIEW_POOL.length]!);

  return {
    count,
    average: Math.round(average * 10) / 10,
    distribution,
    reviews,
  };
}

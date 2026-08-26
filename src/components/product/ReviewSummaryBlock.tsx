import { Star } from "lucide-react";
import type { ReviewSummary } from "@/types";

export function ReviewSummaryBlock({ summary }: { summary: ReviewSummary }) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[240px_1fr]">
      <div className="flex flex-col items-start gap-2 border-b border-line pb-5 md:border-b-0 md:border-r md:pb-0 md:pr-6">
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-extrabold">{summary.average.toFixed(1)}</span>
          <Star size={22} className="fill-star text-star" />
        </div>
        <p className="text-sm text-muted">{summary.count.toLocaleString("en-IN")} ratings</p>
      </div>
      <div className="flex flex-col gap-2">
        {summary.distribution.map((d) => (
          <div key={d.stars} className="flex items-center gap-3 text-xs font-semibold text-muted">
            <span className="w-10 shrink-0">{d.stars} star</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-star" style={{ width: `${d.pct}%` }} />
            </div>
            <span className="w-9 shrink-0 text-right">{d.pct}%</span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-4 md:col-span-2">
        {summary.reviews.map((r, i) => (
          <div key={i} className="flex flex-col gap-2 border-b border-line pb-4 last:border-b-0 last:pb-0">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-tint text-sm font-extrabold text-accent-dark">
                {r.name.charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-extrabold">{r.name}</div>
                <div className="mt-0.5 flex items-center gap-2">
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, s) => (
                      <Star
                        key={s}
                        size={12}
                        className={s < r.stars ? "fill-star text-star" : "text-line"}
                      />
                    ))}
                  </div>
                  <span className="text-[11.5px] text-muted">{r.ago}</span>
                </div>
              </div>
            </div>
            <p className="text-[13.5px] leading-relaxed text-[#4a4d43]">{r.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

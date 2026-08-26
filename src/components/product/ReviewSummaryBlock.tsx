import { Star } from "lucide-react";
import type { ReviewSummary } from "@/types";

export function ReviewSummaryBlock({ summary }: { summary: ReviewSummary }) {
  const filledStars = Math.round(summary.average);

  return (
    <div className="rounded-[16px] border border-line bg-white p-6 sm:p-[26px]">
      <div className="grid grid-cols-1 gap-[22px] pdp:grid-cols-[230px_1fr] pdp:items-start pdp:gap-[30px]">
        <div className="flex flex-col items-center border-b border-line pb-5 text-center pdp:border-b-0 pdp:border-r pdp:pb-0 pdp:pr-6">
          <div className="font-sans text-[46px] font-extrabold leading-none tracking-[-1.5px]">
            {summary.average.toFixed(1)}
          </div>
          <div className="mt-2 mb-1.5 flex justify-center gap-[3px]">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                size={16}
                className={i < filledStars ? "fill-star text-star" : "text-line"}
              />
            ))}
          </div>
          <p className="text-[12.5px] text-muted">
            Based on {summary.count.toLocaleString("en-IN")} reviews
          </p>
          <div className="mt-4 flex w-full flex-col gap-[7px]">
            {summary.distribution.map((d) => (
              <div key={d.stars} className="flex items-center gap-2 text-[11.5px] text-muted">
                <span className="w-[26px] text-right">{d.stars}★</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#eeeee7]">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${d.pct}%` }} />
                </span>
                <span className="w-[30px] text-left">{d.pct}%</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-[18px]">
          {summary.reviews.map((r, i) => (
            <div key={i} className="border-b border-line pb-4 last:border-b-0 last:pb-0">
              <div className="flex items-center gap-[11px]">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-tint text-sm font-extrabold text-accent-dark">
                  {r.name.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-extrabold">{r.name}</div>
                  <div className="mt-[3px] flex items-center gap-2">
                    <div className="flex gap-[2px]">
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
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#4a4d43]">{r.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

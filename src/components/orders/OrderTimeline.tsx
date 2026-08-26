import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import type { OrderTimelineStep } from "@/types";

export function OrderTimeline({ steps }: { steps: OrderTimelineStep[] }) {
  return (
    <div className="relative flex justify-between">
      <div className="absolute left-[8%] right-[8%] top-4 z-[1] h-0.5 bg-line" />
      {steps.map((step) => (
        <div key={step.label} className="relative z-[2] flex flex-1 flex-col items-center gap-2">
          <span
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-extrabold",
              step.done ? "border-accent bg-accent text-white" : "border-line bg-white text-muted",
              step.active && "ring-4 ring-accent/20",
            )}
          >
            <Check size={14} />
          </span>
          <span
            className={cn(
              "max-w-[70px] text-center text-[11px] font-bold leading-[1.2]",
              step.done ? "text-ink" : "text-muted",
            )}
          >
            {step.label}
          </span>
        </div>
      ))}
    </div>
  );
}

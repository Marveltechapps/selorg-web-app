import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import type { OrderTimelineStep } from "@/types";

export function OrderTimeline({ steps }: { steps: OrderTimelineStep[] }) {
  return (
    <div className="flex flex-col gap-0">
      {steps.map((step, i) => (
        <div key={step.label} className="flex gap-3">
          <div className="flex flex-col items-center">
            <span
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2",
                step.done ? "border-accent bg-accent text-white" : "border-line bg-white text-transparent",
                step.active && "ring-4 ring-accent/20",
              )}
            >
              <Check size={14} />
            </span>
            {i < steps.length - 1 ? (
              <span className={cn("w-0.5 flex-1", step.done ? "bg-accent" : "bg-line")} style={{ minHeight: 28 }} />
            ) : null}
          </div>
          <div className="pb-7">
            <div className={cn("text-[13.5px] font-bold", step.done ? "text-ink" : "text-muted")}>
              {step.label}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

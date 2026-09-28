import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import type { OrderTimelineStep } from "@/types";

function clock(iso?: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

/** Order Placed → Order Confirmed → Rider Picked → On the way → Delivered. */
export function TrackJourney({ steps }: { steps: OrderTimelineStep[] }) {
  return (
    <div className="px-2 py-4 sm:px-3">
      <div className="relative flex items-start">
        <div className="absolute left-[10%] right-[10%] top-[11px] flex">
          {steps.slice(0, -1).map((step, index) => (
            <span
              key={step.label}
              className={cn("h-[3px] flex-1", steps[index + 1]?.done ? "bg-[#3dbe6a]" : "bg-[#e4e6df]")}
            />
          ))}
        </div>
        {steps.map((step) => (
          <div key={step.label} className="relative z-[1] flex min-w-0 flex-1 flex-col items-center text-center">
            <span className="flex h-[26px] items-center">
              <span
                className={cn(
                  "flex h-[22px] w-[22px] items-center justify-center rounded-full border-2",
                  step.done
                    ? "border-[#3dbe6a] bg-[#3dbe6a] text-white"
                    : "border-[#d5d8d0] bg-white text-transparent",
                  step.active && "ring-4 ring-[#3dbe6a]/25",
                )}
              >
                {step.done && !step.active ? <Check size={12} strokeWidth={3} /> : null}
                {step.active ? <span className="h-2 w-2 rounded-full bg-white" /> : null}
              </span>
            </span>
            <div
              className={cn(
                "mt-2 max-w-[72px] text-[10px] font-extrabold leading-[1.2] sm:text-[11px]",
                step.active ? "text-[#1f8a45]" : step.done ? "text-[#1a1c16]" : "text-[#9a9c93]",
              )}
            >
              {step.label}
            </div>
            <div className="mt-0.5 min-h-[14px] text-[10px] text-[#8b8e84]">
              {clock(step.at) || (step.active ? "Now" : "")}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

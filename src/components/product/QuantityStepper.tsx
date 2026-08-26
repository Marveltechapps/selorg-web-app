import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/cn";

export function QuantityStepper({
  qty,
  onInc,
  onDec,
  size = "md",
  className,
}: {
  qty: number;
  onInc: () => void;
  onDec: () => void;
  size?: "sm" | "md";
  className?: string;
}) {
  const h = size === "sm" ? "h-9" : "h-[36px]";
  const w = size === "sm" ? "w-8" : "w-[30px]";

  return (
    <div
      className={cn(
        "flex items-center rounded-[10px] bg-accent font-extrabold text-white",
        h,
        className,
      )}
    >
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDec();
        }}
        aria-label="Decrease quantity"
        className={cn("flex items-center justify-center text-white", h, w)}
      >
        <Minus size={16} />
      </button>
      <span className="min-w-[22px] text-center text-sm">{qty}</span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onInc();
        }}
        aria-label="Increase quantity"
        className={cn("flex items-center justify-center text-white", h, w)}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

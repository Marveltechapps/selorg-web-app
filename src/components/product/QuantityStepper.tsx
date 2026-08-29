import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/cn";

const SIZE_CLASSES = {
  sm: { h: "h-9", w: "w-8", icon: 16, text: "text-sm", minW: "min-w-[22px]" },
  md: { h: "h-[36px]", w: "w-[30px]", icon: 16, text: "text-sm", minW: "min-w-[22px]" },
  lg: { h: "h-[54px]", w: "w-[52px]", icon: 20, text: "text-lg", minW: "min-w-[40px]" },
} as const;

export function QuantityStepper({
  qty,
  onInc,
  onDec,
  size = "md",
  variant = "solid",
  className,
}: {
  qty: number;
  onInc: () => void;
  onDec: () => void;
  size?: "sm" | "md" | "lg";
  variant?: "solid" | "outline";
  className?: string;
}) {
  const { h, w, icon, text, minW } = SIZE_CLASSES[size];

  return (
    <div
      className={cn(
        "flex items-center font-extrabold",
        variant === "outline"
          ? "rounded-[14px] border-[1.5px] border-accent bg-accent-tint text-accent-dark"
          : "rounded-[10px] bg-accent text-white",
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
        className={cn("flex items-center justify-center", h, w)}
      >
        <Minus size={icon} />
      </button>
      <span className={cn("text-center", minW, text)}>{qty}</span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onInc();
        }}
        aria-label="Increase quantity"
        className={cn("flex items-center justify-center", h, w)}
      >
        <Plus size={icon} />
      </button>
    </div>
  );
}

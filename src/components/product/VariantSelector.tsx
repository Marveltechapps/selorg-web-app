import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import type { ProductVariant } from "@/types";

export function VariantSelector({
  variants,
  selected,
  onSelect,
}: {
  variants: ProductVariant[];
  selected: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {variants.map((v, i) => (
        <button
          key={v.label}
          onClick={() => onSelect(i)}
          className={cn(
            "rounded-xl border-[1.5px] px-4 py-2.5 text-left text-[13px] font-bold transition-colors",
            i === selected
              ? "border-accent bg-accent-tint text-accent-dark"
              : "border-line text-ink hover:border-accent/50",
          )}
        >
          <div>{v.label}</div>
          <div className="text-xs font-semibold text-muted">{formatMoney(v.price)}</div>
        </button>
      ))}
    </div>
  );
}

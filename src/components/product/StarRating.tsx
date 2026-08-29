import { Star } from "lucide-react";

export function StarRating({
  rating,
  size = 13,
  showValue = true,
  className,
}: {
  rating: number;
  size?: number;
  showValue?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-1 ${className ?? ""}`}>
      <Star size={size} className="fill-star text-star" />
      {showValue ? (
        <span className="text-[11px] font-semibold text-muted">{rating.toFixed(1)}</span>
      ) : null}
    </div>
  );
}

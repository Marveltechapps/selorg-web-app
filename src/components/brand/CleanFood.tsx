import type { LucideIcon } from "lucide-react";
import { BugOff, DnaOff, FlaskConicalOff, ShieldCheck, Sprout } from "lucide-react";
import {
  CLEAN_FOOD_CLAIMS,
  claimLabel,
  type CleanFoodClaim,
} from "@/lib/cleanFood";
import { cn } from "@/lib/cn";

const CLAIM_ICONS: Record<CleanFoodClaim, LucideIcon> = {
  pesticideFree: BugOff,
  fertilizerFree: Sprout,
  chemicalFree: FlaskConicalOff,
  nonGmo: DnaOff,
};

const ALL_CLAIMS = CLEAN_FOOD_CLAIMS.map((c) => c.key);

type BadgeTone = "light" | "dark" | "onImage";

const TONE_CLASS: Record<BadgeTone, string> = {
  light: "border-accent-line bg-accent-tint text-accent-dark",
  dark: "border-[#3c4433] bg-[#2a3024] text-[#d7dccb]",
  onImage: "border-white/30 bg-white/[.18] text-white",
};

/**
 * Brand-level placements pass no `claims` and get the full promise; product-level
 * placements must pass only the claims backed by that product's master-sheet flags.
 */
export function CleanFoodBadges({
  claims = ALL_CLAIMS,
  tone = "light",
  size = "md",
  className,
}: {
  claims?: ReadonlyArray<CleanFoodClaim>;
  tone?: BadgeTone;
  size?: "sm" | "md";
  className?: string;
}) {
  if (claims.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap gap-2", className)} aria-label="Clean food promise">
      {claims.map((key) => {
        const Icon = CLAIM_ICONS[key];
        return (
          <li
            key={key}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border font-extrabold",
              size === "md" ? "px-3 py-1.5 text-[12.5px]" : "px-2.5 py-1 text-[11.5px]",
              TONE_CLASS[tone],
            )}
          >
            <Icon size={size === "md" ? 14 : 12} strokeWidth={2.2} aria-hidden />
            {claimLabel(key)}
          </li>
        );
      })}
    </ul>
  );
}

/** Tiny overlay chips for product cards. */
export function CleanFoodCardChips({ claims }: { claims: ReadonlyArray<CleanFoodClaim> }) {
  if (claims.length === 0) return null;
  return (
    <div className="pointer-events-none absolute right-1.5 top-1.5 z-10 flex flex-col items-end gap-1 sm:right-2 sm:top-2">
      {claims.map((key) => (
        <span
          key={key}
          className="rounded-md bg-accent-dark/90 px-1.5 py-[2px] text-[9px] font-extrabold leading-tight text-white sm:text-[10px]"
        >
          {claimLabel(key)}
        </span>
      ))}
    </div>
  );
}

/** Persistent "Clean Food Promise" strip for category, cart and checkout. */
export function CleanFoodPromise({
  title = "Clean Food Promise",
  subtitle,
  className,
}: {
  title?: string;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-app border border-accent-line bg-white px-4 py-3.5", className)}>
      <div className="mb-2.5 flex items-center gap-2 text-[13.5px] font-extrabold text-ink">
        <ShieldCheck size={17} className="shrink-0 text-accent-dark" aria-hidden />
        {title}
      </div>
      {subtitle ? <p className="-mt-1.5 mb-2.5 text-[12px] text-muted">{subtitle}</p> : null}
      <CleanFoodBadges size="sm" />
    </div>
  );
}

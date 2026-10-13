import type { Brand } from "./types";
// Resolved by next.config.ts / vitest.config.mts to src/brands/<BRAND>/index.ts.
import active from "@brand/active";

export const brand: Brand = active;
export const brandColors = brand.colors;
export const brandCopy = brand.copy;

/** CSS custom properties that differ from the Selorg defaults in globals.css. */
export function brandCssVars(b: Brand = brand): string {
  if (b.key === "selorg") return "";
  const c = b.colors;
  return [
    `--color-accent:${c.accent}`,
    `--color-accent-dark:${c.accentDark}`,
    `--color-accent-tint:${c.accentTint}`,
    `--color-accent-line:${c.accentLine}`,
    `--color-accent-ink:${c.accentInk}`,
    `--color-accent-hover:${c.accentHover}`,
    `--color-on-accent:${c.onAccent}`,
    `--brand-shadow-rgb:${c.shadowRgb}`,
    `--brand-scrim-1:${c.scrimRgb[0]}`,
    `--brand-scrim-2:${c.scrimRgb[1]}`,
    `--brand-scrim-3:${c.scrimRgb[2]}`,
  ].join(";");
}

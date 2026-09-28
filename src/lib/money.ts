/** Snap a rupee amount to paise. This is the only rounding step for cart math. */
export function roundInr(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function inrEquals(a: number, b: number): boolean {
  return roundInr(a) === roundInr(b);
}

const inrAmount = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Display rupees with paise so a row of prices adds up to the charged total. */
export function formatMoney(value: number): string {
  return `₹${inrAmount.format(roundInr(value))}`;
}

export function formatDiscountPct(pct: number): string {
  return `-${pct}%`;
}

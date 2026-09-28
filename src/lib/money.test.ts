import { describe, expect, it } from "vitest";
import { formatMoney, inrEquals, roundInr } from "./money";

describe("formatMoney", () => {
  it("keeps paise so displayed rows can add up to the charged amount", () => {
    expect(formatMoney(10.5)).toBe("₹10.50");
    expect(formatMoney(412.49)).toBe("₹412.49");
    expect(formatMoney(1234)).toBe("₹1,234.00");
  });

  it("rounds once to paise", () => {
    expect(roundInr(10.505)).toBe(10.51);
    expect(inrEquals(10.5, 10.504)).toBe(true);
    expect(inrEquals(412.49, 412)).toBe(false);
  });
});

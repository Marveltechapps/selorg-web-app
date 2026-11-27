import { describe, expect, it } from "vitest";
import { cancellationNotice, isCancelAllowed } from "./cancellation";

describe("server cancellation eligibility", () => {
  it("shows the button only when the server allows cancellation", () => {
    expect(isCancelAllowed({ allowed: true, canCancel: true })).toBe(true);
    expect(isCancelAllowed({ allowed: true, cancellationFee: 12.5, isPastFreeWindow: true })).toBe(true);
    expect(isCancelAllowed({ canCancel: true })).toBe(true);
  });

  it("hides the button when the server refuses, including limit and invalid-order reasons", () => {
    expect(isCancelAllowed({ allowed: false, reason: "Daily cancellation limit reached" })).toBe(false);
    expect(isCancelAllowed({ allowed: false, reason: "Weekly cancellation limit reached" })).toBe(false);
    expect(isCancelAllowed({ allowed: false, reason: "Order not found" })).toBe(false);
    expect(isCancelAllowed({ allowed: false, reason: 'Cannot cancel order in "cancelled" status' })).toBe(false);
    expect(isCancelAllowed(null)).toBe(false);
    expect(isCancelAllowed({})).toBe(false);
  });

  it("does not treat a failed check as permission to cancel", () => {
    expect(cancellationNotice(null, "error")).toMatch(/stays unavailable/i);
    expect(isCancelAllowed(null)).toBe(false);
  });

  it("discloses a fee, a free window, and a refused reason before confirmation", () => {
    expect(cancellationNotice({ allowed: true, cancellationFee: 0, isPastFreeWindow: false }, "ready")).toMatch(/for free/i);
    expect(cancellationNotice({ allowed: true, cancellationFee: 15, isPastFreeWindow: true }, "ready")).toMatch(/₹15\.00/);
    expect(cancellationNotice({ allowed: true, cancellationFee: 0, isPastFreeWindow: true }, "ready")).toMatch(/free cancellation window has ended/i);
    expect(cancellationNotice({ allowed: false, reason: "Daily cancellation limit reached" }, "ready")).toBe(
      "Daily cancellation limit reached",
    );
    expect(cancellationNotice({ allowed: false, reason: "Weekly cancellation limit reached" }, "ready")).toBe(
      "Weekly cancellation limit reached",
    );
  });
});

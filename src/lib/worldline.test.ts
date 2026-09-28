import { describe, expect, it } from "vitest";
import { friendlyGatewayError, isWorldlinePaidStatus } from "./worldline";

describe("friendlyGatewayError", () => {
  it("maps Worldline config failures to a COD hint on checkout", () => {
    expect(friendlyGatewayError(new Error("Worldline configuration incomplete"))).toMatch(
      /Cash on Delivery/i,
    );
  });

  it("does not tell wallet top-up shoppers to use COD", () => {
    const msg = friendlyGatewayError(new Error("Paynimo merchant not configured"), "wallet");
    expect(msg).toMatch(/wallet was not charged/i);
    expect(msg).not.toMatch(/Cash on Delivery/i);
  });

  it("passes through unrelated errors", () => {
    expect(friendlyGatewayError(new Error("Please select an address"))).toBe("Please select an address");
  });

  it("maps a stalled Paynimo script to the unavailable copy", () => {
    expect(friendlyGatewayError(new Error("Paynimo checkout script timed out"))).toMatch(/Cash on Delivery/i);
  });
});

describe("isWorldlinePaidStatus", () => {
  it("does not treat a wallet credit as an order payment", () => {
    expect(isWorldlinePaidStatus({ walletCredited: true, paymentStatus: "pending" })).toBe(false);
    expect(isWorldlinePaidStatus({ purpose: "wallet_topup", walletCredited: true })).toBe(true);
    expect(isWorldlinePaidStatus({ uiState: "PAID" })).toBe(true);
  });
});

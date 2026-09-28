import { describe, expect, it } from "vitest";
import { notificationHref } from "./notificationLink";

describe("notificationHref", () => {
  it("opens the order that the notification is about", () => {
    expect(
      notificationHref({
        category: "order",
        data: { orderId: "6ab2696b83ce0025b35a6541", status: "on-the-way" },
      }),
    ).toBe("/orders/6ab2696b83ce0025b35a6541");
  });

  it("keeps campaign links inside the site", () => {
    expect(notificationHref({ data: { deepLink: "/offers" } })).toBe("/offers");
    expect(notificationHref({ data: { deepLink: "https://evil.example/phish" } })).toBe("/account");
  });

  it("sends wallet, refund, offer, and support notices to their screens", () => {
    expect(notificationHref({ category: "wallet", data: { type: "WALLET_CREDIT" } })).toBe("/account/wallet");
    expect(notificationHref({ category: "wallet", data: { type: "REFUND_COMPLETED" } })).toBe("/account/refunds");
    expect(notificationHref({ category: "offers" })).toBe("/offers");
    expect(notificationHref({ category: "system", data: { ticketId: "65aa11bb22cc33dd44ee55ff" } })).toBe(
      "/support/65aa11bb22cc33dd44ee55ff",
    );
  });
});

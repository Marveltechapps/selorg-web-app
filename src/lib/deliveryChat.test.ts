import { describe, expect, it } from "vitest";
import { chatEventToMessage, mergeChatMessages } from "./deliveryChat";
import type { DeliveryChatMessage } from "@/services/orderService";

const saved: DeliveryChatMessage = {
  messageId: "dm-1",
  orderId: "order-1",
  senderType: "rider",
  senderId: "rider-1",
  body: "At the gate",
  createdAt: "2026-11-05T10:00:00.000Z",
};

describe("delivery chat events", () => {
  it("turns one rider event into one visible message, including an order-number alias", () => {
    const message = chatEventToMessage(
      {
        messageId: "dm-1",
        orderId: "ORD-9",
        orderIds: ["order-1", "ORD-9"],
        senderType: "rider",
        senderId: "rider-1",
        body: "At the gate",
        createdAt: "2026-11-05T10:00:00.000Z",
      },
      "order-1",
    );
    expect(message?.body).toBe("At the gate");
    expect(chatEventToMessage({ messageId: "dm-2", orderId: "other", body: "no", createdAt: "2026-11-05T10:00:00.000Z" }, "order-1")).toBeNull();
  });

  it("does not duplicate a message that arrived on the socket and again from polling", () => {
    const polled = { ...saved };
    expect(mergeChatMessages([saved], [polled, { ...saved, messageId: "dm-2", body: "Second", createdAt: "2026-11-05T10:01:00.000Z" }])).toEqual([
      saved,
      { ...saved, messageId: "dm-2", body: "Second", createdAt: "2026-11-05T10:01:00.000Z" },
    ]);
  });
});

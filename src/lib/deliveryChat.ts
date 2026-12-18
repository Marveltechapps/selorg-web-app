import type { DeliveryChatMessage } from "@/services/orderService";

export const DELIVERY_CHAT_POLL_MS = 15_000;

export interface DeliveryChatEvent {
  messageId?: string;
  orderId?: string;
  orderIds?: string[];
  senderType?: string;
  senderId?: string;
  body?: string;
  createdAt?: string;
}

/** Accept the saved order id or any alias (order number / Mongo id) the server includes. */
export function chatMessageMatchesOrder(payload: DeliveryChatEvent | null | undefined, orderId: string): boolean {
  if (!payload?.messageId || !orderId) return false;
  if (payload.orderId === orderId) return true;
  if (Array.isArray(payload.orderIds) && payload.orderIds.includes(orderId)) return true;
  if (!payload.orderId && (!payload.orderIds || payload.orderIds.length === 0)) return true;
  return false;
}

export function chatEventToMessage(payload: DeliveryChatEvent, orderId: string): DeliveryChatMessage | null {
  if (!chatMessageMatchesOrder(payload, orderId)) return null;
  if (!payload.messageId || !payload.body || !payload.createdAt) return null;
  const senderType = payload.senderType === "customer" || payload.senderType === "admin" ? payload.senderType : "rider";
  return {
    messageId: payload.messageId,
    orderId: payload.orderId || orderId,
    senderType,
    senderId: payload.senderId || "",
    body: payload.body,
    createdAt: payload.createdAt,
  };
}

/** Keep one row per message id so a socket event and a poll cannot double-render it. */
export function mergeChatMessages(current: DeliveryChatMessage[], incoming: DeliveryChatMessage[]): DeliveryChatMessage[] {
  const byId = new Map<string, DeliveryChatMessage>();
  for (const row of current) byId.set(row.messageId, row);
  for (const row of incoming) {
    if (row.messageId) byId.set(row.messageId, row);
  }
  return [...byId.values()].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

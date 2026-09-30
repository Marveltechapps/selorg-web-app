import type { InboxNotification } from "@/services/notificationsService";

function textId(value: unknown): string | null {
  const id = String(value ?? "").trim();
  if (!/^[a-zA-Z0-9_-]{6,80}$/.test(id)) return null;
  return id;
}

/** Only same-site paths. Blocks protocol-relative and external URLs. */
function internalPath(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("://")) return null;
  return raw;
}

function dataString(data: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

/** Screen a notification should open. Every known kind maps to a page. */
export function notificationHref(
  notification: Partial<Pick<InboxNotification, "category" | "data" | "title" | "body">>,
): string {
  const data = notification.data ?? {};
  const linked = internalPath(dataString(data, ["deepLink", "url", "href", "path", "screen"]));
  if (linked) return linked;

  const orderId = textId(data.orderId);
  if (orderId) return `/orders/${orderId}`;

  const productId = textId(data.productId);
  if (productId) return `/product/${productId}`;

  const ticketId = textId(data.ticketId);
  if (ticketId) return `/support/${ticketId}`;

  const kind = `${notification.category || ""} ${dataString(data, ["type", "category", "event"])} ${notification.title || ""}`.toLowerCase();

  if (/refund/.test(kind)) return "/account/refunds";
  if (/wallet|top-?up|topup/.test(kind)) return "/account/wallet";
  if (/offer|promo|coupon/.test(kind)) return "/offers";
  if (/support|ticket|help/.test(kind)) return "/account/help";
  if (/order|deliver|rider|packed|payment/.test(kind)) return "/account/orders";
  if (/welcome/.test(kind)) return "/";
  return "/account";
}

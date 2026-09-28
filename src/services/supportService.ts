import { apiGet, apiPost } from "./api";

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  description?: string;
  category?: string;
  priority?: string;
  status: string;
  channel?: string;
  orderNumber?: string;
  attachments?: unknown[];
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string | null;
  noteCount?: number;
  canReopen?: boolean;
}

export interface SupportMessage {
  id: string;
  text?: string;
  message?: string;
  content?: string;
  sender?: string;
  senderType?: string;
  authorName?: string;
  attachments?: unknown[];
  timestamp: string;
}

function asRecord(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
}

function pickId(raw: Record<string, unknown>): string {
  return String(raw.id || raw._id || "");
}

function toTicket(raw: unknown): SupportTicket {
  const outer = asRecord(raw);
  const nested = asRecord(outer.ticket);
  const r = pickId(nested) ? nested : outer;
  return {
    id: pickId(r),
    ticketNumber: String(r.ticketNumber || ""),
    subject: String(r.subject || "Support request"),
    description: r.description != null ? String(r.description) : undefined,
    category: r.category != null ? String(r.category) : undefined,
    priority: r.priority != null ? String(r.priority) : undefined,
    status: String(r.status || "open"),
    channel: r.channel != null ? String(r.channel) : undefined,
    orderNumber: r.orderNumber != null ? String(r.orderNumber) : undefined,
    createdAt: String(r.createdAt || ""),
    updatedAt: r.updatedAt != null ? String(r.updatedAt) : undefined,
    resolvedAt: r.resolvedAt != null ? String(r.resolvedAt) : null,
    noteCount: typeof r.noteCount === "number" ? r.noteCount : undefined,
    canReopen: Boolean(r.canReopen),
  };
}

function toMessage(raw: unknown): SupportMessage {
  const r = asRecord(raw);
  const text = String(r.text || r.message || r.content || r.body || "");
  return {
    id: pickId(r),
    text,
    message: text,
    content: text,
    sender: r.sender != null ? String(r.sender) : undefined,
    senderType: r.senderType != null ? String(r.senderType) : r.type != null ? String(r.type) : undefined,
    authorName: r.authorName != null ? String(r.authorName) : undefined,
    timestamp: String(r.timestamp || r.createdAt || ""),
  };
}

function toTicketList(raw: unknown): SupportTicket[] {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray((raw as { tickets?: unknown[] } | null)?.tickets)
      ? (raw as { tickets: unknown[] }).tickets
      : [];
  return list.map(toTicket).filter((t) => t.id);
}

function toMessageList(raw: unknown): SupportMessage[] {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray((raw as { messages?: unknown[] } | null)?.messages)
      ? (raw as { messages: unknown[] }).messages
      : [];
  return list.map(toMessage);
}

export const supportService = {
  async listTickets(): Promise<SupportTicket[]> {
    const raw = await apiGet<unknown>("/support/tickets");
    return toTicketList(raw);
  },

  async getActiveTicket(orderNumber?: string): Promise<SupportTicket | null> {
    const q = orderNumber ? `?orderNumber=${encodeURIComponent(orderNumber)}` : "";
    const raw = await apiGet<unknown>(`/support/tickets/active${q}`);
    if (!raw) return null;
    const ticket = toTicket(raw);
    return ticket.id ? ticket : null;
  },

  async createTicket(input: {
    subject?: string;
    description?: string;
    message?: string;
    category?: string;
    priority?: string;
    orderNumber?: string;
    orderId?: string;
  }): Promise<SupportTicket> {
    return toTicket(await apiPost<unknown>("/support/tickets", input));
  },

  async reopenTicket(ticketId: string): Promise<SupportTicket> {
    return toTicket(await apiPost<unknown>(`/support/tickets/${ticketId}/reopen`));
  },

  async getMessages(ticketId: string): Promise<SupportMessage[]> {
    const result = await apiGet<unknown>(`/support/tickets/${ticketId}/messages`);
    return toMessageList(result);
  },

  async sendMessage(ticketId: string, message: string): Promise<SupportMessage> {
    return toMessage(await apiPost<unknown>(`/support/tickets/${ticketId}/messages`, { message }));
  },
};

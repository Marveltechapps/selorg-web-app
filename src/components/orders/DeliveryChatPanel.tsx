"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Phone, Send } from "lucide-react";
import { cn } from "@/lib/cn";
import { orderService, type DeliveryChatMessage } from "@/services/orderService";
import { getSocket } from "@/services/socket";
import { chatEventToMessage, DELIVERY_CHAT_POLL_MS, mergeChatMessages, type DeliveryChatEvent } from "@/lib/deliveryChat";

function telHref(phone: string) {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}

function timeLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function DeliveryChatPanel({
  orderId,
  partnerName,
  phone,
  onBack,
}: {
  orderId: string;
  partnerName: string;
  phone?: string;
  onBack: () => void;
}) {
  const [messages, setMessages] = useState<DeliveryChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const href = phone ? telHref(phone) : "";

  useEffect(() => {
    let cancelled = false;
    void orderService
      .listDeliveryChat(orderId)
      .then((rows) => {
        if (!cancelled) setMessages((prev) => mergeChatMessages(prev, rows));
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load messages. Try again in a moment.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  useEffect(() => {
    const socket = getSocket();
    const onMessage = (payload: DeliveryChatEvent) => {
      const message = chatEventToMessage(payload, orderId);
      if (!message) return;
      setMessages((prev) => mergeChatMessages(prev, [message]));
    };
    if (socket) socket.on("chat:message", onMessage);
    const timer = window.setInterval(() => {
      void orderService
        .listDeliveryChat(orderId)
        .then((rows) => setMessages((prev) => mergeChatMessages(prev, rows)))
        .catch(() => undefined);
    }, DELIVERY_CHAT_POLL_MS);
    return () => {
      if (socket) socket.off("chat:message", onMessage);
      window.clearInterval(timer);
    };
  }, [orderId]);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [messages, loading]);

  const send = async () => {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError("");
    const clientMessageId = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `web-${Date.now()}`;
    try {
      const saved = await orderService.sendDeliveryChat(orderId, body, clientMessageId);
      setDraft("");
      setMessages((prev) => mergeChatMessages(prev, [saved]));
    } catch {
      setError("Message wasn't sent. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-[min(72vh,640px)] min-h-[420px] flex-col bg-white">
      <header className="flex items-center gap-3 border-b border-line px-3 py-3 sm:px-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to tracking"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-line"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-extrabold">Chat with {partnerName}</div>
          <div className="text-[12px] text-muted">Your delivery partner</div>
        </div>
        {href ? (
          <a href={href} className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#b7e7c6] px-3 text-[12.5px] font-extrabold text-[#1f8a45]">
            <Phone size={14} /> Call
          </a>
        ) : null}
      </header>

      <div ref={scroller} className="flex flex-1 flex-col gap-2 overflow-y-auto bg-[#f7f8f4] px-3 py-4 sm:px-4">
        {loading ? <p className="text-center text-[13px] text-muted">Loading messages…</p> : null}
        {!loading && messages.length === 0 ? (
          <p className="mx-auto max-w-[260px] text-center text-[13px] leading-relaxed text-muted">
            Message {partnerName} about a landmark, gate code, or where to leave the order.
          </p>
        ) : null}
        {messages.map((message) => {
          const mine = message.senderType === "customer";
          return (
            <div key={message.messageId} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[80%] rounded-2xl px-3 py-2 text-[13.5px] leading-snug",
                  mine ? "rounded-br-md bg-[#1f8a45] text-white" : "rounded-bl-md bg-white text-[#1a1c16]",
                )}
              >
                <div>{message.body}</div>
                <div className={cn("mt-1 text-[10px]", mine ? "text-white/80" : "text-[#8b8e84]")}>
                  {timeLabel(message.createdAt)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {error ? <p className="px-4 pt-2 text-[12px] font-semibold text-warn">{error}</p> : null}

      <form
        className="flex items-center gap-2 border-t border-line p-3"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={`Message ${partnerName}`}
          maxLength={500}
          className="h-11 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm outline-none focus:border-[#1f8a45]"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          aria-label="Send message"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1f8a45] text-white disabled:bg-[#e4e6df] disabled:text-[#9a9c93]"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}

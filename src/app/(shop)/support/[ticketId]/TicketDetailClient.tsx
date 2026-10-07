"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { supportService, type SupportMessage } from "@/services/supportService";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useUI } from "@/context/UIContext";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

export function TicketDetailClient() {
  const loggedIn = useRequireAuth();
  const params = useParams();
  const ticketId = String(params.ticketId ?? "");
  const { showToast } = useUI();
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [canReopen, setCanReopen] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [sending, setSending] = useState(false);
  const sendingLock = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    if (!ticketId) {
      setError("Missing ticket id");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [list, tickets] = await Promise.all([
        supportService.getMessages(ticketId),
        supportService.listTickets().catch(() => []),
      ]);
      setMessages(list);
      setCanReopen(Boolean(tickets.find((ticket) => ticket.id === ticketId)?.canReopen));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this conversation");
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    if (!loggedIn) return;
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, loggedIn]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, loading]);

  const send = async () => {
    if (sendingLock.current) return;
    if (!reply.trim()) {
      showToast("Type a reply before sending.");
      return;
    }
    if (reply.trim().length > 2000) {
      showToast("Reply must be 2,000 characters or less.");
      return;
    }
    sendingLock.current = true;
    setSending(true);
    try {
      const created = await supportService.sendMessage(ticketId, reply.trim());
      setReply("");
      setMessages((prev) => (created.id ? [...prev, created] : prev));
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not send your reply");
    } finally {
      sendingLock.current = false;
      setSending(false);
    }
  };

  if (!loggedIn) return null;

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-8 sm:px-8">
      <Link href="/account/help#chat" className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-accent-dark">
        <ArrowLeft size={16} /> Back to support
      </Link>

      {loading ? (
        <div className="rounded-2xl border border-line bg-white p-4">
          <div className="flex flex-col gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2 border-b border-line pb-3 last:border-0">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-[#ffd9cf] bg-[#fff2ef] p-5">
          <p className="text-sm font-semibold text-warn">{error}</p>
          <Button size="sm" className="mt-3" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-white">
          <div ref={listRef} className="max-h-[420px] divide-y divide-line overflow-y-auto p-4">
            {messages.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">No messages yet. Send the first reply below.</p>
            ) : (
              messages.map((m, i) => (
                <div key={m.id || `msg-${i}`} className="py-3">
                  <div className="mb-1 text-[11px] font-bold text-muted">
                    {m.authorName ?? m.sender ?? m.senderType ?? "Support"}
                    {m.timestamp ? (
                      <span className="ml-2 font-semibold opacity-70">
                        {new Date(m.timestamp).toLocaleString()}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm whitespace-pre-wrap">{m.text ?? m.message ?? m.content}</p>
                </div>
              ))
            )}
          </div>
          <div className="border-t border-line p-4">
            <textarea
              value={reply}
              maxLength={2000}
              onChange={(e) => setReply(e.target.value.slice(0, 2000))}
              placeholder="Type your reply…"
              rows={3}
              className="mb-3 w-full rounded-xl border border-line px-3 py-2.5 text-sm outline-none focus:border-accent"
            />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={sending || !reply.trim()} onClick={() => void send()}>
                {sending ? "Sending…" : "Send reply"}
              </Button>
              {canReopen ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={reopening}
                  onClick={() => {
                    setReopening(true);
                    void supportService
                      .reopenTicket(ticketId)
                      .then(() => {
                        showToast("Conversation reopened");
                        setCanReopen(false);
                        return load();
                      })
                      .catch((err) => {
                        showToast(err instanceof Error ? err.message : "Could not reopen this chat");
                      })
                      .finally(() => setReopening(false));
                  }}
                >
                  {reopening ? "Reopening…" : "Reopen"}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

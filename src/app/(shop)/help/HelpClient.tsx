"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Clock3, HelpCircle, Mail, MessageCircle, Phone } from "lucide-react";
import { useAppConfig } from "@/context/AppConfigContext";
import { useUI } from "@/context/UIContext";
import { useMounted } from "@/hooks/useMounted";
import { getToken } from "@/services/session";
import { supportService, type SupportTicket } from "@/services/supportService";
import { contentService, type FaqItem } from "@/services/contentService";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { PanelListSkeleton } from "@/components/ui/page-skeletons";
import { cn } from "@/lib/cn";
import { brand } from "@/brands";
import {
  formatDisplayPhone,
  mailtoHref,
  telHref,
  whatsappHref,
} from "@/lib/supportContact";

const TICKET_CATEGORIES = [
  { value: "order", label: "Order" },
  { value: "payment", label: "Payment" },
  { value: "delivery", label: "Delivery" },
  { value: "account", label: "Account" },
  { value: "technical", label: "Technical" },
  { value: "feedback", label: "Feedback" },
];

export function HelpClient({ embedded = false }: { embedded?: boolean }) {
  const router = useRouter();
  const { support } = useAppConfig();
  const { showToast } = useUI();
  const mounted = useMounted();
  const helpPath = embedded ? "/account/help" : "/help";
  const policiesPath = embedded ? "/account/policies" : "/policies";

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [faqPreview, setFaqPreview] = useState<FaqItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("order");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const loadTickets = useCallback(async () => {
    if (!getToken()) {
      setTickets([]);
      setActiveTicketId(null);
      return;
    }
    setTicketsLoading(true);
    try {
      const [list, active] = await Promise.all([
        supportService.listTickets(),
        supportService.getActiveTicket().catch(() => null),
      ]);
      setTickets(list);
      setActiveTicketId(active?.id || null);
    } catch {
      /* keep empty — guest or offline */
    } finally {
      setTicketsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
    void contentService
      .getFaq()
      .then((r) => setFaqPreview((r.data ?? []).slice(0, 5)))
      .catch(() => undefined);

    if (typeof window !== "undefined" && window.location.hash === "#chat" && getToken()) {
      setShowForm(true);
    }
  }, [loadTickets]);

  const openChat = () => {
    if (!getToken()) {
      router.push(`/auth?redirect=${encodeURIComponent(`${helpPath}#chat`)}`);
      return;
    }
    setShowForm(true);
  };

  const createTicket = async () => {
    if (!getToken()) {
      router.push(`/auth?redirect=${encodeURIComponent(`${helpPath}#chat`)}`);
      return;
    }
    if (subject.trim().length < 3) {
      const msg = "Enter a subject of at least 3 characters.";
      setFormError(msg);
      showToast(msg);
      return;
    }
    if (description.trim().length < 10) {
      const msg = "Describe the issue in at least 10 characters.";
      setFormError(msg);
      showToast(msg);
      return;
    }
    setFormError("");
    setSubmitting(true);
    try {
      const ticket = await supportService.createTicket({
        subject: subject.trim() || "Support request",
        description: description.trim(),
        category,
      });
      setSubject("");
      setDescription("");
      setShowForm(false);
      await loadTickets();
      showToast("Support ticket created");
      if (ticket?.id) {
        router.push(`/support/${ticket.id}`);
      }
    } catch {
      showToast("Could not create ticket");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={cn(embedded ? "pb-2" : "wrap max-w-[980px] pb-14 pt-6 sm:pt-8")}>
      {/* Hero — one composition */}
      <section
        className={cn(
          "relative overflow-hidden bg-[#1a2116] text-white",
          embedded ? "rounded-2xl px-5 py-6 sm:px-6 sm:py-7" : "rounded-[22px] px-5 py-8 sm:px-9 sm:py-10",
        )}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          style={{
            background:
              "radial-gradient(ellipse 80% 70% at 100% 0%, rgb(var(--brand-scrim-1) / 0.45), transparent 55%), radial-gradient(ellipse 60% 50% at 0% 100%, rgb(var(--brand-scrim-2) / 0.35), transparent 50%)",
          }}
        />
        <div className="relative max-w-[520px]">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-accent">{brand.name}</p>
          <h1
            className={cn(
              "mt-2 font-extrabold leading-tight tracking-tight",
              embedded ? "text-[22px] sm:text-[26px]" : "text-[28px] sm:text-[34px]",
            )}
          >
            Help &amp; Support
          </h1>
          <p className="mt-2.5 text-[14px] leading-relaxed text-white/75 sm:text-[15px]">
            Call us, start a chat, or email — we&apos;re here for orders, payments, delivery, and wallet help.
          </p>
          {support.workingHours || support.responseTime ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] text-white/65">
              {support.workingHours ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 size={14} className="text-accent" />
                  {support.workingHours}
                </span>
              ) : null}
              {support.workingHours && support.responseTime ? (
                <span className="hidden h-1 w-1 rounded-full bg-white/35 sm:inline-block" />
              ) : null}
              {support.responseTime ? <span>{support.responseTime}</span> : null}
            </div>
          ) : null}
        </div>
      </section>

      {/* Contact channels */}
      <section className="mt-5 grid gap-3 sm:grid-cols-3">
        {support.phone ? (
        <a
          href={telHref(support.phone)}
          className="group flex flex-col rounded-2xl border border-line bg-white p-5 transition-colors hover:border-accent"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-accent-tint text-accent-dark transition-transform group-hover:scale-105">
            <Phone size={20} />
          </span>
          <h2 className="mt-3.5 text-[15px] font-extrabold">Call</h2>
          <p className="mt-1 text-[12.5px] leading-snug text-muted">{`Speak with ${brand.name} support`}</p>
          <span className="mt-3 text-sm font-extrabold text-accent-dark">
            {formatDisplayPhone(support.phone)}
          </span>
        </a>
        ) : null}

        <button
          type="button"
          onClick={openChat}
          className="group flex flex-col rounded-2xl border border-line bg-white p-5 text-left transition-colors hover:border-accent"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-accent-tint text-accent-dark transition-transform group-hover:scale-105">
            <MessageCircle size={20} />
          </span>
          <h2 className="mt-3.5 text-[15px] font-extrabold">Chat</h2>
          <p className="mt-1 text-[12.5px] leading-snug text-muted">
            {support.liveChatEnabled ? "In-app ticket chat with our team" : "Message our support team"}
          </p>
          <span className="mt-3 text-sm font-extrabold text-accent-dark">Start a conversation</span>
        </button>

        {support.email ? (
        <a
          href={mailtoHref(support.email)}
          className="group flex flex-col rounded-2xl border border-line bg-white p-5 transition-colors hover:border-accent"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-accent-tint text-accent-dark transition-transform group-hover:scale-105">
            <Mail size={20} />
          </span>
          <h2 className="mt-3.5 text-[15px] font-extrabold">Email</h2>
          <p className="mt-1 text-[12.5px] leading-snug text-muted">Send details &amp; attachments via mail</p>
          <span className="mt-3 break-all text-sm font-extrabold text-accent-dark">{support.email}</span>
        </a>
        ) : null}
      </section>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-line bg-accent-tint/40 px-4 py-3.5">
        {support.whatsapp ? (
        <p className="text-[13px] text-muted">
          Prefer WhatsApp? Message us on{" "}
          <a
            href={whatsappHref(support.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-accent-dark"
          >
            {formatDisplayPhone(support.whatsapp)}
          </a>
        </p>
        ) : null}
        <Link href={policiesPath} className="text-[13px] font-bold text-accent-dark">
          View all policies →
        </Link>
      </div>

      {/* FAQ preview */}
      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-extrabold">Popular questions</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">Answers from our help centre</p>
          </div>
          <Link href="/faq" className="shrink-0 text-[13px] font-bold text-accent-dark">
            All FAQs
          </Link>
        </div>
        {faqPreview.length === 0 ? (
          <Link
            href="/faq"
            className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 hover:border-accent"
          >
            <HelpCircle size={18} className="text-accent-dark" />
            <span className="text-sm font-bold">Browse the full FAQ</span>
            <ChevronRight size={16} className="ml-auto text-muted" />
          </Link>
        ) : (
          <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
            {faqPreview.map((item, i) => (
              <details
                key={item.id}
                className={cn("group px-4 py-3.5", i > 0 && "border-t border-line")}
              >
                <summary className="cursor-pointer list-none text-[13.5px] font-bold marker:content-none [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center justify-between gap-3">
                    {item.question}
                    <ChevronRight
                      size={15}
                      className="shrink-0 text-muted transition-transform group-open:rotate-90"
                    />
                  </span>
                </summary>
                <p className="mt-2 pr-6 text-[13px] leading-relaxed text-muted">{item.answer}</p>
              </details>
            ))}
          </div>
        )}
      </section>

      <Modal open={showForm} onClose={() => setShowForm(false)} title="Chat with support" className="max-w-lg overflow-y-auto">
        <p className="mb-4 text-[13px] text-muted">Tell us what you need help with. We’ll open the conversation on its own screen.</p>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="mb-3 w-full rounded-xl border border-line px-3 py-2.5 text-sm outline-none focus:border-accent"
        >
          {TICKET_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <input
          value={subject}
          maxLength={200}
          onChange={(e) => {
            setFormError("");
            setSubject(e.target.value);
          }}
          placeholder="Subject"
          aria-invalid={Boolean(formError)}
          className="mb-3 w-full rounded-xl border border-line px-3 py-2.5 text-sm outline-none focus:border-accent"
        />
        <textarea
          value={description}
          maxLength={2000}
          onChange={(e) => {
            setFormError("");
            setDescription(e.target.value);
          }}
          placeholder="Describe your issue… include order ID if relevant"
          rows={4}
          className="mb-2 w-full rounded-xl border border-line px-3 py-2.5 text-sm outline-none focus:border-accent"
        />
        {formError ? (
          <p role="alert" className="mb-3 text-xs font-semibold text-warn">
            {formError}
          </p>
        ) : (
          <div className="mb-2" />
        )}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={submitting} onClick={() => void createTicket()}>
            {submitting ? "Sending…" : "Start chat"}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setShowForm(false)}>
            Cancel
          </Button>
        </div>
      </Modal>

      {/* Past conversations — new chats start from the Chat card */}
      <section className="mt-8">
        <div className="mb-3">
          <h2 className="text-[15px] font-extrabold">Your conversations</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">Open a chat to continue on its own screen</p>
        </div>

        {activeTicketId ? (
          <Link
            href={`/support/${activeTicketId}`}
            className="mb-3 flex items-center justify-between rounded-2xl border border-accent bg-accent-tint px-4 py-3 text-sm font-extrabold text-accent-dark"
          >
            Continue your open chat
            <ChevronRight size={16} />
          </Link>
        ) : null}

        {!mounted || ticketsLoading ? (
          <PanelListSkeleton rows={3} />
        ) : !getToken() ? (
          <div className="rounded-2xl border border-dashed border-line py-10 text-center">
            <MessageCircle size={28} className="mx-auto mb-2 text-muted" />
            <p className="text-sm text-muted">Sign in to view and start support chats.</p>
            <Button
              size="sm"
              className="mt-3"
              onClick={() => router.push(`/auth?redirect=${encodeURIComponent(`${helpPath}#chat`)}`)}
            >
              Sign in to chat
            </Button>
          </div>
        ) : tickets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line py-12 text-center">
            <MessageCircle size={28} className="mx-auto mb-2 text-muted" />
            <p className="text-sm text-muted">No conversations yet. Start a chat above.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {tickets.filter((t) => t.id).map((t) => (
              <Link
                key={t.id}
                href={`/support/${t.id}`}
                className="rounded-2xl border border-line bg-white p-4 transition-colors hover:border-accent"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-extrabold">{t.subject}</div>
                    <div className="mt-1 text-xs text-muted">
                      #{t.ticketNumber} · {t.category}
                    </div>
                  </div>
                  <span className="flex shrink-0 flex-col items-end gap-2">
                    <span className="rounded-full bg-accent-tint px-2.5 py-1 text-[11px] font-bold capitalize text-accent-dark">
                      {t.status}
                    </span>
                    {t.canReopen ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          void supportService
                            .reopenTicket(t.id)
                            .then(() => {
                              showToast("Conversation reopened");
                              return loadTickets();
                            })
                            .catch((err) => {
                              showToast(err instanceof Error ? err.message : "Could not reopen this chat");
                            });
                        }}
                        className="text-[11px] font-extrabold text-accent-dark"
                      >
                        Reopen
                      </button>
                    ) : null}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, ChevronRight } from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import { useUI } from "@/context/UIContext";
import { useNotificationsInbox } from "@/context/NotificationsInboxContext";
import { notificationHref } from "@/lib/notificationLink";
import { Switch } from "@/components/ui/Switch";
import { PanelListSkeleton } from "@/components/ui/page-skeletons";
import {
  currentWebPushPermission,
  disableWebPush,
  enableWebPush,
  isWebPushEnabled,
  type WebPushPermission,
} from "@/services/webPush";

const PREF_ROWS: { key: "offers" | "sms" | "whatsapp"; title: string; sub: string }[] = [
  { key: "offers", title: "Offers & promotions", sub: "Deals, coupons and sale alerts" },
  { key: "sms", title: "SMS updates", sub: "Order status over SMS" },
  { key: "whatsapp", title: "WhatsApp updates", sub: "Delivery alerts on WhatsApp" },
];

function formatWhen(iso: string) {
  try {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  } catch {
    return "";
  }
}

export function NotificationsClient() {
  const router = useRouter();
  const { showToast } = useUI();
  const { prefs, togglePref } = usePreferences();
  const { notifications, unreadCount, loading, error, markRead, markAllRead, markUnread, deleteNotification } =
    useNotificationsInbox();
  const [pushPermission, setPushPermission] = useState<WebPushPermission>("default");
  const [pushOn, setPushOn] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    const permission = currentWebPushPermission();
    setPushPermission(permission);
    if (permission !== "granted") return;
    void isWebPushEnabled().then(setPushOn).catch(() => setPushOn(false));
  }, []);

  const toggleBrowserPush = async () => {
    if (pushBusy) return;
    if (pushPermission === "unsupported") {
      showToast("This browser does not support push notifications");
      return;
    }
    if (pushPermission === "insecure") {
      showToast("Push needs HTTPS or localhost. Open the site on a secure address.");
      return;
    }
    if (pushPermission === "denied") {
      showToast("Notifications are blocked. Allow them in the browser site settings.");
      return;
    }
    setPushBusy(true);
    try {
      if (pushOn) {
        await disableWebPush();
        setPushOn(false);
        showToast("Browser alerts turned off");
        return;
      }
      const next = await enableWebPush();
      if (next === "subscribed") {
        setPushPermission("granted");
        setPushOn(true);
        showToast("Browser alerts are on");
        return;
      }
      setPushPermission(next);
      if (next === "denied") showToast("Notifications are blocked. Allow them in the browser site settings.");
      else if (next === "insecure") showToast("Push needs HTTPS or localhost. Open the site on a secure address.");
      else if (next === "unsupported") showToast("This browser does not support push notifications");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not enable browser alerts");
    } finally {
      setPushBusy(false);
    }
  };

  const openNotification = (id: string, read: boolean, href: string) => {
    if (!read) void markRead(id);
    router.push(href);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="w-full min-w-0 rounded-2xl border border-line bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Bell size={18} className="text-accent-dark" /> Inbox
            {unreadCount > 0 ? (
              <span className="rounded-full bg-warn px-2 py-0.5 text-[11px] font-extrabold text-white">
                {unreadCount}
              </span>
            ) : null}
          </h2>
          {unreadCount > 0 ? (
            <button
              onClick={() => void markAllRead()}
              className="flex items-center gap-1 text-xs font-bold text-accent-dark"
            >
              <CheckCheck size={14} /> Mark all read
            </button>
          ) : null}
        </div>

        {loading ? (
          <PanelListSkeleton rows={5} />
        ) : error ? (
          <div className="rounded-xl border border-[#ffd9cf] bg-[#fff2ef] p-4 text-sm font-semibold text-warn">
            {error}
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted">No notifications yet</div>
        ) : (
          <div className="flex flex-col divide-y divide-line">
            {notifications.map((n) => (
              <div
                key={n.id}
                role="link"
                tabIndex={0}
                onClick={() => openNotification(n.id, n.read, notificationHref(n))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") openNotification(n.id, n.read, notificationHref(n));
                }}
                className={`flex cursor-pointer items-start gap-3 py-3.5 text-left first:pt-0 last:pb-0 ${
                  !n.read ? "opacity-100" : "opacity-70"
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className={`text-sm font-bold ${!n.read ? "text-ink" : "text-muted"}`}>
                      {!n.read ? <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-accent" /> : null}
                      {n.title}
                    </span>
                    <span className="shrink-0 text-[11px] text-muted">{formatWhen(n.createdAt)}</span>
                  </span>
                  <p className="text-[13px] leading-relaxed text-muted">{n.body}</p>
                  <span className="mt-2 flex gap-3 text-[11px] font-bold">
                    {n.read ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void markUnread(n.id);
                        }}
                        className="text-accent-dark"
                      >
                        Mark unread
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void deleteNotification(n.id);
                      }}
                      className="text-warn"
                    >
                      Delete
                    </button>
                  </span>
                </span>
                <ChevronRight size={16} className="mt-1 shrink-0 text-muted" />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="w-full min-w-0 rounded-2xl border border-line bg-white p-6">
        <h2 className="mb-4 text-lg font-extrabold">Notification preferences</h2>
        <div className="flex flex-col">
          <div className="flex items-center justify-between border-b border-line py-3.5">
            <div>
              <div className="text-sm font-bold">Browser alerts</div>
              <div className="mt-0.5 text-xs text-muted">
                {pushPermission === "denied"
                  ? "Blocked in this browser. Allow notifications in site settings."
                  : pushPermission === "insecure"
                    ? "Available on HTTPS or localhost only."
                    : "Order updates when this tab is in the background"}
              </div>
            </div>
            <Switch
              checked={pushOn}
              disabled={pushBusy || pushPermission === "unsupported" || pushPermission === "insecure" || pushPermission === "denied"}
              aria-label="Browser alerts"
              onChange={() => void toggleBrowserPush()}
            />
          </div>
          {PREF_ROWS.map((row) => (
            <div key={row.key} className="flex items-center justify-between border-b border-line py-3.5 last:border-b-0">
              <div>
                <div className="text-sm font-bold">{row.title}</div>
                <div className="mt-0.5 text-xs text-muted">{row.sub}</div>
              </div>
              <Switch checked={prefs[row.key]} onChange={() => togglePref(row.key)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

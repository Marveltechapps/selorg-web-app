"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  notificationsService,
  type InboxNotification,
} from "@/services/notificationsService";
import { closeSocket, getSocket } from "@/services/socket";
import { getToken, onAuthChange } from "@/services/session";

interface NotificationsInboxContextValue {
  notifications: InboxNotification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  markUnread: (id: string) => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
}

const NotificationsInboxContext = createContext<NotificationsInboxContextValue | null>(null);

function asInboxNotification(payload: unknown): InboxNotification | null {
  if (!payload || typeof payload !== "object") return null;
  const row = payload as Partial<InboxNotification>;
  if (!row.id || !row.title) return null;
  return {
    id: String(row.id),
    title: String(row.title),
    body: String(row.body ?? ""),
    read: Boolean(row.read),
    category: row.category,
    data: row.data,
    createdAt: row.createdAt ? String(row.createdAt) : new Date().toISOString(),
    deliveryStatus: row.deliveryStatus,
  };
}

export function NotificationsInboxProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<InboxNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingLive = useRef<Map<string, InboxNotification>>(new Map());
  const seenIds = useRef(new Set<string>());

  const refresh = useCallback(async (opts?: { silent?: boolean }) => {
    if (!getToken()) {
      pendingLive.current.clear();
      seenIds.current.clear();
      setNotifications([]);
      setUnreadCount(0);
      closeSocket();
      return;
    }
    if (!opts?.silent) setLoading(true);
    setError(null);
    try {
      const [list, count] = await Promise.all([
        notificationsService.list({ limit: 50 }),
        notificationsService.getUnreadCount(),
      ]);
      const fetchedIds = new Set(list.data.map((n) => n.id));
      for (const n of list.data) seenIds.current.add(n.id);
      for (const id of [...pendingLive.current.keys()]) {
        if (fetchedIds.has(id)) pendingLive.current.delete(id);
      }
      const extras = [...pendingLive.current.values()];
      setNotifications(extras.length ? [...extras, ...list.data].slice(0, 50) : list.data);
      const extraUnread = [...pendingLive.current.values()].filter((n) => !n.read).length;
      setUnreadCount(count + extraUnread);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load notifications");
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }, []);

  const applyIncoming = useCallback((payload: unknown) => {
    const incoming = asInboxNotification(payload);
    if (!incoming) {
      void refresh({ silent: true });
      return;
    }
    if (seenIds.current.has(incoming.id)) return;
    seenIds.current.add(incoming.id);
    pendingLive.current.set(incoming.id, incoming);
    setNotifications((prev) => [incoming, ...prev].slice(0, 50));
    if (!incoming.read) setUnreadCount((c) => c + 1);
  }, [refresh]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);
    const unsub = onAuthChange(() => {
      void refresh();
    });
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, [refresh]);

  useEffect(() => {
    let socket = getSocket();
    const onCreated = (payload: unknown) => applyIncoming(payload);
    const bind = (next: NonNullable<ReturnType<typeof getSocket>>) => {
      next.on("notification:created", onCreated);
    };
    const unbind = (next: NonNullable<ReturnType<typeof getSocket>>) => {
      next.off("notification:created", onCreated);
    };
    if (socket) bind(socket);

    const unsub = onAuthChange(() => {
      if (socket) unbind(socket);
      socket = getSocket();
      if (socket) bind(socket);
    });

    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh({ silent: true });
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      if (socket) unbind(socket);
      unsub();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [applyIncoming, refresh]);

  const markRead = useCallback(async (id: string) => {
    await notificationsService.markRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  }, []);

  const markAllRead = useCallback(async () => {
    await notificationsService.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  }, []);

  const markUnread = useCallback(async (id: string) => {
    await notificationsService.markUnread(id);
    setNotifications((prev) => {
      const target = prev.find((n) => n.id === id);
      if (!target?.read) return prev;
      return prev.map((n) => (n.id === id ? { ...n, read: false } : n));
    });
    setUnreadCount((c) => c + 1);
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    const current = notifications.find((n) => n.id === id);
    await notificationsService.deleteNotification(id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (current && !current.read) setUnreadCount((c) => Math.max(0, c - 1));
  }, [notifications]);

  return (
    <NotificationsInboxContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        error,
        refresh,
        markRead,
        markAllRead,
        markUnread,
        deleteNotification,
      }}
    >
      {children}
    </NotificationsInboxContext.Provider>
  );
}

export function useNotificationsInbox(): NotificationsInboxContextValue {
  const ctx = useContext(NotificationsInboxContext);
  if (!ctx) throw new Error("useNotificationsInbox must be used within NotificationsInboxProvider");
  return ctx;
}

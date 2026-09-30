"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { HappyDeliveryScreen } from "@/components/orders/HappyDeliveryScreen";
import { useOrders } from "@/context/OrdersContext";
import { useUI } from "@/context/UIContext";
import { decorateOrder } from "@/lib/orders";
import { getSocket } from "@/services/socket";
import { useSocketLinkState } from "@/hooks/useSocketLinkState";
import type { Order } from "@/types";

const SEEN_KEY = "selorg.happyDelivery.seen";
/** Re-open the celebration if the customer comes back shortly after delivery. */
const FRESH_MS = 6 * 60 * 60 * 1000;

function isFreshDelivery(order: Order): boolean {
  const at = order.stepTimes?.[4];
  if (!at) return false;
  const ts = Date.parse(at);
  return Number.isFinite(ts) && Date.now() - ts < FRESH_MS;
}

function orderIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/orders\/([^/]+)$/);
  return match?.[1] ?? null;
}

function readSeen(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    const ids = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(ids) ? ids.map(String) : []);
  } catch {
    return new Set();
  }
}

export function HappyDeliveryHost() {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useUI();
  const { orders, refreshOrder, rateOrder } = useOrders();
  const socketLink = useSocketLinkState();
  const [celebrationId, setCelebrationId] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const seenRef = useRef<Set<string> | null>(null);
  const prevStatus = useRef<Map<string, Order["status"]>>(new Map());
  const timelineRefresh = useRef(new Set<string>());

  const seen = useCallback(() => {
    if (!seenRef.current) seenRef.current = readSeen();
    return seenRef.current;
  }, []);

  const open = useCallback(
    (orderId: string) => {
      if (seen().has(orderId)) return;
      setCelebrationId(orderId);
    },
    [seen],
  );

  const dismiss = useCallback(
    (orderId: string) => {
      const ids = seen();
      ids.add(orderId);
      try {
        localStorage.setItem(SEEN_KEY, JSON.stringify([...ids].slice(-50)));
      } catch {
        /* private mode */
      }
      setCelebrationId((current) => (current === orderId ? null : current));
      setRating(0);
      setComment("");
    },
    [seen],
  );

  useEffect(() => {
    const seenIds = seen();
    for (const order of orders) {
      const prev = prevStatus.current.get(order.id);
      prevStatus.current.set(order.id, order.status);
      if (prev && prev !== "Delivered" && order.status === "Delivered") {
        open(order.id);
      }
    }
    const pathId = orderIdFromPath(pathname);
    if (!pathId) return;
    const current = orders.find((order) => order.id === pathId);
    if (!current || current.status !== "Delivered" || seenIds.has(current.id)) return;
    if (isFreshDelivery(current)) {
      open(current.id);
      return;
    }
    if (!current.stepTimes?.[4] && !timelineRefresh.current.has(current.id)) {
      timelineRefresh.current.add(current.id);
      void refreshOrder(current.id);
    }
  }, [open, orders, pathname, refreshOrder, seen]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onDelivered = (payload: { orderId?: string | null }) => {
      const orderId = payload?.orderId ? String(payload.orderId) : "";
      if (!orderId || seen().has(orderId)) return;
      void refreshOrder(orderId).then((order) => {
        if (order?.status === "Delivered") open(order.id);
      });
    };
    socket.on("order.delivered", onDelivered);
    return () => {
      socket.off("order.delivered", onDelivered);
    };
  }, [open, refreshOrder, seen, socketLink]);

  const order = orders.find((item) => item.id === celebrationId);
  const decorated = order ? decorateOrder(order) : null;

  const closeCelebration = useCallback(() => {
    if (celebrationId) dismiss(celebrationId);
  }, [celebrationId, dismiss]);

  const viewOrder = useCallback(() => {
    if (!celebrationId) return;
    const id = celebrationId;
    dismiss(id);
    if (orderIdFromPath(pathname) !== id) router.push(`/orders/${id}`);
  }, [celebrationId, dismiss, pathname, router]);

  const submit = async () => {
    if (!decorated) return;
    if (rating < 1) {
      showToast("Please select a rating");
      return;
    }
    setSubmitting(true);
    try {
      await rateOrder(decorated.id, rating, comment || undefined);
      dismiss(decorated.id);
    } catch {
      showToast("Could not submit rating");
    } finally {
      setSubmitting(false);
    }
  };

  if (!decorated?.isDelivered) return null;

  return (
    <HappyDeliveryScreen
      order={decorated}
      rating={rating}
      comment={comment}
      submitting={submitting}
      onRating={setRating}
      onComment={setComment}
      onSubmit={() => void submit()}
      onClose={closeCelebration}
      onViewOrder={viewOrder}
    />
  );
}

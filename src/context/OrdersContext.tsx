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
import { formatOrderDate, isLiveTrackableOrder } from "@/lib/orders";
import { formatAddressArea, formatAddressLine } from "@/lib/formatAddress";
import type { OrderPaymentStatus } from "@/types";
import {
  TRACK_PROGRESS_CAP,
  TRACK_PROGRESS_STEP,
  TRACK_TICK_MS,
} from "@/lib/constants";
import { orderService } from "@/services/orderService";
import { getSocket } from "@/services/socket";
import type { ApiOrder, OrderTrackingResult } from "@/services/orderService";
import { ApiError } from "@/services/api";
import { getToken, onAuthChange } from "@/services/session";
import type { Order } from "@/types";
import type { AddressType } from "@/types";
import { useAddresses } from "./AddressContext";
import { useAuth } from "./AuthContext";
import { useCart } from "./CartContext";
import { useCheckout } from "./CheckoutContext";
import { useUI } from "./UIContext";
import { useWallet } from "./WalletContext";
import { useAccountReset } from "./AccountResetContext";

const STATUS_MAP: Record<string, { label: Order["status"]; index: number }> = {
  pending: { label: "Order Placed", index: 0 },
  confirmed: { label: "Order Confirmed", index: 1 },
  // Store packing still sits on "Order Confirmed". "Rider Picked" starts only
  // once the rider has the order, which the API reports as on-the-way.
  "getting-packed": { label: "Order Confirmed", index: 1 },
  "on-the-way": { label: "On the way", index: 3 },
  arrived: { label: "On the way", index: 3 },
  delivered: { label: "Delivered", index: 4 },
  cancelled: { label: "Cancelled", index: -1 },
};

/** Timeline events that are not the order's current status, mapped onto the
 *  five customer steps. First timestamp for a step wins. */
const TIMELINE_STEP_INDEX: Record<string, number> = {
  pending: 0,
  confirmed: 1,
  "getting-packed": 1,
  accepted: 1,
  rider_at_store: 1,
  darkstore_awaiting_picker: 1,
  darkstore_picking: 1,
  darkstore_packed: 1,
  darkstore_ready_for_pickup: 1,
  darkstore_handed_over: 1,
  picked_up: 2,
  "on-the-way": 3,
  arrived: 3,
  delivered: 4,
};

function orderIdOf(raw: ApiOrder): string {
  return String(raw._id ?? raw.id ?? raw.orderNumber ?? "");
}

/** `timeline[]` on the order detail response carries the real time each status
 *  was reached; index it by progress step so the rail can show it. */
function toStepTimes(raw: ApiOrder): Record<number, string> | undefined {
  const entries = raw.timeline ?? [];
  if (entries.length === 0) return undefined;
  const times: Record<number, string> = {};
  for (const entry of entries) {
    const key = entry.status?.toLowerCase() ?? "";
    const index = TIMELINE_STEP_INDEX[key];
    if (index == null || index < 0 || !entry.timestamp) continue;
    if (!times[index]) times[index] = entry.timestamp;
    // Pickup and "on the way" are one backend transition. Stamp Rider Picked
    // with that same time when a separate picked_up event was not recorded.
    if (key === "on-the-way" && !times[2]) times[2] = entry.timestamp;
  }
  return Object.keys(times).length > 0 ? times : undefined;
}

function toStepNotes(raw: ApiOrder): Record<number, string> | undefined {
  const entries = raw.timeline ?? [];
  if (entries.length === 0) return undefined;
  const notes: Record<number, string> = {};
  for (const entry of entries) {
    const step = STATUS_MAP[entry.status?.toLowerCase() ?? ""];
    const note = String(entry.note || "").trim();
    if (step && step.index >= 0 && note) notes[step.index] = note;
  }
  return Object.keys(notes).length > 0 ? notes : undefined;
}

function toLocalOrder(raw: ApiOrder, profile: { name: string }): Order {
  const mapped = STATUS_MAP[raw.status?.toLowerCase()] ?? { label: "Order Placed" as const, index: 0 };
  const items = raw.items ?? [];
  const sub =
    raw.subtotal ??
    raw.itemTotal ??
    items.reduce((s, i) => s + (i.price ?? 0) * i.quantity, 0);
  const addr = raw.deliveryAddress ?? raw.address;
  const etaMin = raw.deliveryTimeMinutes ?? raw.tracking?.etaMin;
  const eta =
    raw.estimatedDeliveryMessage ??
    raw.eta ??
    (etaMin != null ? `Arriving in ${etaMin} min` : "Processing");

  const paymentStatusRaw = (raw.paymentStatus ?? "").toLowerCase();
  const paymentStatus: OrderPaymentStatus | undefined =
    paymentStatusRaw === "paid" ||
    paymentStatusRaw === "cod_pending" ||
    paymentStatusRaw === "pending" ||
    paymentStatusRaw === "failed"
      ? paymentStatusRaw
      : undefined;

  return {
    id: orderIdOf(raw),
    orderNumber: raw.orderNumber || undefined,
    date: formatOrderDate(new Date(raw.createdAt ?? Date.now())),
    status: mapped.label,
    statusIndex: mapped.index,
    eta,
    delivery: raw.deliveryFee ?? 0,
    handling: raw.handlingCharge ?? 0,
    tax: raw.totalTax ?? 0,
    tip: raw.deliveryTip ?? 0,
    discount: raw.discount ?? 0,
    sub,
    total: raw.total ?? raw.totalBill ?? sub,
    payment:
      raw.paymentMethodDisplay ??
      raw.paymentMethod?.display ??
      raw.paymentMethodType ??
      "UPI",
    paymentStatus,
    paymentType: raw.paymentMethod?.type ?? raw.paymentMethodType,
    onlineAmount: typeof raw.onlineAmountDue === "number" ? raw.onlineAmountDue : undefined,
    addr: {
      type: (["Home", "Work", "Other"].includes(addr?.label ?? "")
        ? addr!.label
        : "Home") as AddressType,
      name: profile.name,
      line: formatAddressLine({
        line1: addr?.line1 || addr?.address || "",
        line2: addr?.line2 || "",
        landmark: addr?.landmark || "",
        city: addr?.city || "",
        state: addr?.state || "",
        pincode: addr?.pincode || "",
      }),
      area: formatAddressArea({
        line1: addr?.line1 || "",
        line2: addr?.line2 || "",
        landmark: addr?.landmark || "",
        city: addr?.city || "",
        state: addr?.state || "",
        pincode: addr?.pincode || "",
      }),
      latitude: typeof addr?.latitude === "number" ? addr.latitude : undefined,
      longitude: typeof addr?.longitude === "number" ? addr.longitude : undefined,
    },
    items: items.map((it) => ({
      name: it.productName ?? it.name ?? it.productId,
      emoji: "🛒",
      bg: "#f5f5f5",
      qty: it.quantity,
      variant: it.variantSize ?? it.variant ?? "1 unit",
      price: it.price ?? 0,
      photo: it.image ?? it.photo,
    })),
    stepTimes: toStepTimes(raw),
    stepNotes: toStepNotes(raw),
    ratingScore: typeof raw.ratingScore === "number" ? raw.ratingScore : undefined,
    ratingComment: raw.ratingComment || undefined,
    refundStatus: raw.refundStatus || undefined,
  };
}

export interface RiderInfo {
  name: string;
  phone?: string;
  rating?: number;
  vehicle?: string;
  initial: string;
  latitude?: number;
  longitude?: number;
  /** True only when tracking returned a delivery partner, not a GPS-only placeholder. */
  assigned?: boolean;
}

export interface TrackingMapPoint {
  latitude: number;
  longitude: number;
  name?: string;
}

export interface TrackingMap {
  destination: TrackingMapPoint | null;
  store: TrackingMapPoint | null;
}

function toMapPoint(
  point?: { latitude?: number; longitude?: number; name?: string } | null,
): TrackingMapPoint | null {
  if (!point || typeof point.latitude !== "number" || typeof point.longitude !== "number") return null;
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) return null;
  return { latitude: point.latitude, longitude: point.longitude, name: point.name };
}

type PlaceOrderOptions = {
  clearCartOnSuccess?: boolean;
  /** Set when the order is for someone else. Omit to keep the account holder as the contact. */
  receiver?: { name?: string; phone?: string };
};

interface OrdersContextValue {
  orders: Order[];
  activeOrder: Order | null;
  loading: boolean;
  orderDetailLoading: boolean;
  placeOrder: (options?: PlaceOrderOptions) => Promise<string>;
  cancelOrder: (
    orderId: string,
    reason?: string,
    refund?: {
      method: "wallet" | "original_payment" | "bank_transfer";
      bankAccount?: { accountHolder: string; accountNumber: string; ifsc: string; bankName: string };
    },
  ) => Promise<void>;
  reorder: (orderId: string) => Promise<boolean>;
  rateOrder: (orderId: string, rating: number, comment?: string) => Promise<void>;
  getOrder: (orderId: string) => Order | undefined;
  fetchOrderById: (orderId: string) => Promise<Order | undefined>;
  /** Always reloads one order from the API and updates local state. */
  refreshOrder: (orderId: string) => Promise<Order | undefined>;
  trackProgress: number;
  etaSecs: number;
  riderInfo: RiderInfo | null;
  trackingMap: TrackingMap;
  startTracking: (orderId: string) => void;
  resetTracking: () => void;
  applyLiveRider: (latitude: number, longitude: number) => void;
  refreshActiveOrder: () => Promise<void>;
}

const OrdersContext = createContext<OrdersContextValue | null>(null);

export function OrdersProvider({ children }: { children: ReactNode }) {
  const { showToast } = useUI();
  const { lines, totals, clearCart, couponApplied, refreshFromServer } = useCart();
  const { addresses, selectedAddr } = useAddresses();
  const { profile } = useAuth();
  const { refreshWallet, clearWalletCheckoutFlag } = useWallet();
  const { paymentMethod, slot, receiver, deliveryTip } = useCheckout();
  const { resetToken } = useAccountReset();

  const [orders, setOrders] = useState<Order[]>([]);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [orderDetailLoading, setOrderDetailLoading] = useState(false);
  const [trackProgress, setTrackProgress] = useState(0.34);
  const [riderInfo, setRiderInfo] = useState<RiderInfo | null>(null);
  const [trackingMap, setTrackingMap] = useState<TrackingMap>({ destination: null, store: null });
  const etaSecs = Math.max(0, Math.round((1 - trackProgress) * 720));
  const trackTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const trackingOrderId = useRef<string | null>(null);
  const placeIdempotencyKeyRef = useRef<string | null>(null);
  const trackingHandlersRef = useRef<{
    onGps: (payload: { orderId?: string; latitude?: number; longitude?: number }) => void;
    onStatus: (payload: { orderId?: string }) => void;
    statusEvents: readonly string[];
  } | null>(null);
  const ordersRef = useRef(orders);
  const cancelInFlight = useRef(new Set<string>());
  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  const [handledResetToken, setHandledResetToken] = useState(resetToken);
  if (resetToken !== handledResetToken) {
    setHandledResetToken(resetToken);
    setOrders([]);
  }

  const refreshActiveOrder = useCallback(async () => {
    if (!getToken()) {
      setActiveOrder(null);
      return;
    }
    try {
      const raw = await orderService.getActiveOrder();
      if (raw) {
        const order = toLocalOrder(raw, { name: profile.name });
        setActiveOrder(isLiveTrackableOrder(order) ? order : null);
      } else {
        setActiveOrder(null);
      }
    } catch {
      /* keep previous */
    }
  }, [profile.name]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!getToken()) {
        setOrders([]);
        setActiveOrder(null);
        return;
      }
      setLoading(true);
      try {
        const [raw, active] = await Promise.all([
          orderService.listOrders({ limit: 50 }),
          orderService.getActiveOrder(),
        ]);
        if (!cancelled) {
          setOrders(raw.map((o) => toLocalOrder(o, { name: profile.name })));
          const mappedActive = active ? toLocalOrder(active, { name: profile.name }) : null;
          setActiveOrder(mappedActive && isLiveTrackableOrder(mappedActive) ? mappedActive : null);
        }
      } catch {
        // keep whatever was shown
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    const unsub = onAuthChange(load);
    return () => {
      cancelled = true;
      unsub();
    };
  }, [profile.name]);

  const getOrder = useCallback(
    (orderId: string) => orders.find((o) => o.id === orderId),
    [orders],
  );

  const fetchOrderById = useCallback(
    async (orderId: string): Promise<Order | undefined> => {
      const cached = orders.find((o) => o.id === orderId);
      if (cached) return cached;
      if (!getToken()) return undefined;

      setOrderDetailLoading(true);
      try {
        const raw = await orderService.getOrderById(orderId);
        const order = toLocalOrder(raw, { name: profile.name });
        setOrders((prev) => {
          if (prev.some((o) => o.id === orderId)) {
            return prev.map((o) => (o.id === orderId ? order : o));
          }
          return [order, ...prev];
        });
        return order;
      } catch {
        return undefined;
      } finally {
        setOrderDetailLoading(false);
      }
    },
    [orders, profile.name],
  );

  const refreshOrder = useCallback(async (orderId: string): Promise<Order | undefined> => {
    if (!getToken()) return undefined;
    try {
      const raw = await orderService.getOrderById(orderId);
      const order = toLocalOrder(raw, { name: profile.name });
      setOrders((prev) =>
        prev.some((o) => o.id === order.id) ? prev.map((o) => (o.id === order.id ? order : o)) : [order, ...prev],
      );
      setActiveOrder((current) => {
        if (current?.id !== order.id) return current;
        return isLiveTrackableOrder(order) ? order : null;
      });
      return order;
    } catch {
      return undefined;
    }
  }, [profile.name]);

  const placeOrder = useCallback(
    async (options?: PlaceOrderOptions): Promise<string> => {
      const clearCartOnSuccess = options?.clearCartOnSuccess ?? true;
      const giftName = options?.receiver?.name?.trim() || "";
      const giftPhone = options?.receiver?.phone?.trim() || "";
      const address = addresses.find((a) => a.id === selectedAddr);

      const apiItems = lines.map((l) => ({
        productId: l.product.id,
        variantId: l.variant.variantId,
        quantity: l.qty,
      }));

      // Backend only applies Selorg Wallet when paymentMethodType is "wallet"/"selorg_wallet".
      // Partial wallet + online remainder is handled server-side (onlineAmountDue / requiresOnlinePayment).
      const useWalletPay = paymentMethod === "wallet" || totals.walletUsed > 0;
      const payType = useWalletPay
        ? "wallet"
        : (
            { upi: "upi", card: "card", netbanking: "digital", cod: "cash", wallet: "wallet" } as Record<
              string,
              string
            >
          )[paymentMethod] ?? "upi";

      if (getToken() && address && apiItems.length > 0) {
        const newIdempotencyKey = () =>
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        if (!placeIdempotencyKeyRef.current) {
          placeIdempotencyKeyRef.current = newIdempotencyKey();
        }
        // Keep this key for the whole attempt, including retries. Clearing it
        // on a duplicate-key error made the server treat the retry as a new order.
        const raw = await orderService.createOrder(
          {
            items: apiItems,
            addressId: address.id,
            paymentMethodType: payType as "card" | "upi" | "cash" | "wallet" | "digital",
            couponCode: couponApplied?.code,
            customerName: giftName || undefined,
            customerPhone: giftPhone || undefined,
            deliveryNotes: receiver.note.trim() || undefined,
            deliverySlotOptionId: slot || "now",
            deliveryMode: slot && slot !== "now" ? "scheduled" : "express",
            deliveryTip: deliveryTip > 0 ? deliveryTip : undefined,
          },
          { idempotencyKey: placeIdempotencyKeyRef.current },
        );
        try {
          placeIdempotencyKeyRef.current = null;
          const order = toLocalOrder(raw, { name: profile.name });
          if (!order.id) {
            throw new Error("Order was created but no order id was returned. Please check My Orders.");
          }
          setOrders((prev) => [order, ...prev]);
          // Unpaid gateway drafts stay off the home/header track widgets until payment settles.
          if (isLiveTrackableOrder(order)) {
            setActiveOrder(order);
          }
          if (useWalletPay) {
            // Server already debited the ledger — sync UI from GET /wallet/balance.
            clearWalletCheckoutFlag();
            void refreshWallet();
          }
          if (clearCartOnSuccess) await clearCart();
          // Do not invent a fake TXN* id — gateway txn ids come from Paynimo
          // session/bridge; COD has no transaction id to show.
          return order.id;
        } catch (err) {
          // Keep idempotency key so a client retry cannot create a duplicate order.
          throw err;
        }
      }

      if (!getToken()) {
        throw new Error("Please sign in to place your order.");
      }

      throw new Error(
        address
          ? "Could not place your order. Please check your cart and try again."
          : "Please select a delivery address before placing your order.",
      );
    },
    [
      addresses,
      clearCart,
      clearWalletCheckoutFlag,
      couponApplied,
      lines,
      paymentMethod,
      profile.name,
      receiver.name,
      receiver.note,
      receiver.phone,
      refreshWallet,
      selectedAddr,
      slot,
      deliveryTip,
      totals,
    ],
  );

  const cancelOrder = useCallback(
    async (
      orderId: string,
      reason?: string,
      refund?: {
        method: "wallet" | "original_payment" | "bank_transfer";
        bankAccount?: { accountHolder: string; accountNumber: string; ifsc: string; bankName: string };
      },
    ) => {
      const trimmed = reason?.trim();
      if (!trimmed) {
        showToast("Please select a reason to cancel");
        throw new Error("Please select a reason to cancel");
      }
      if (cancelInFlight.current.has(orderId)) {
        throw new Error("Cancellation is already in progress");
      }
      cancelInFlight.current.add(orderId);
      let snapshot: Order | undefined;
      try {
        setOrders((prev) => {
          snapshot = prev.find((o) => o.id === orderId);
          return prev.map((o) =>
            o.id === orderId ? { ...o, status: "Cancelled" as const, statusIndex: -1 } : o,
          );
        });
        setActiveOrder((prev) => (prev?.id === orderId ? null : prev));
        try {
          if (!getToken()) {
            throw new Error("Please sign in to cancel this order");
          }
          await orderService.cancelOrder(orderId, {
            reason: trimmed,
            refundMethod: refund?.method,
            bankAccount: refund?.bankAccount,
          });
          showToast(
            refund?.method === "wallet"
              ? "Order cancelled. The refund is in your Selorg Wallet."
              : refund?.method === "original_payment" || refund?.method === "bank_transfer"
                ? "Order cancelled. Worldline is refunding the UPI, card, or net-banking payment."
                : "Order cancelled",
          );
        } catch (err) {
          const message =
            err instanceof ApiError
              ? err.message
              : err instanceof Error
                ? err.message
                : "Could not cancel order";
          showToast(message);
          if (snapshot) {
            const restored = snapshot;
            setOrders((prev) => prev.map((o) => (o.id === orderId ? restored : o)));
            if (isLiveTrackableOrder(restored)) {
              setActiveOrder((prev) => prev ?? restored);
            }
          }
          void refreshActiveOrder();
          throw err instanceof Error ? err : new Error(message);
        }
      } finally {
        cancelInFlight.current.delete(orderId);
      }
    },
    [refreshActiveOrder, showToast],
  );

  const reorder = useCallback(
    async (orderId: string) => {
      if (getToken()) {
        try {
          await orderService.reorder(orderId);
          await refreshFromServer();
          showToast("Items added to cart");
          return true;
        } catch {
          showToast("Could not reorder items");
          return false;
        }
      }
      showToast("Please sign in to reorder");
      return false;
    },
    [refreshFromServer, showToast],
  );

  const clearTrackTimer = useCallback(() => {
    if (trackTimer.current) {
      clearInterval(trackTimer.current);
      trackTimer.current = null;
    }
  }, []);

  const rateOrder = useCallback(
    async (orderId: string, rating: number, comment?: string) => {
      if (!getToken()) {
        showToast("Please sign in to rate your order");
        return;
      }
      await orderService.rateOrder(orderId, rating, comment);
      await fetchOrderById(orderId);
      showToast("Thank you for your feedback!");
    },
    [fetchOrderById, showToast],
  );

  const pollTracking = useCallback(async (orderId: string) => {
    if (!getToken()) {
      return;
    }
    try {
      const tracking = await orderService.getTracking(orderId) as OrderTrackingResult;
      const statusKey = tracking.status?.toLowerCase() ?? "";
      const mapped = STATUS_MAP[statusKey];

      setTrackingMap({
        destination: toMapPoint(tracking.destination),
        store: toMapPoint(tracking.storeLocation),
      });

      const partner = tracking.deliveryPartner;
      const loc = tracking.riderLocation;
      if (partner?.name) {
        setRiderInfo({
          name: partner.name,
          phone: partner.phone,
          rating: partner.rating,
          vehicle: partner.vehicle,
          initial: partner.initial ?? partner.name.charAt(0).toUpperCase(),
          latitude: loc?.latitude,
          longitude: loc?.longitude,
          assigned: true,
        });
      } else if (loc?.latitude != null && loc?.longitude != null) {
        setRiderInfo((prev) =>
          prev
            ? { ...prev, latitude: loc.latitude, longitude: loc.longitude }
            : null,
        );
      }

      if (mapped) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: mapped.label,
                  statusIndex: mapped.index,
                  eta:
                    tracking.deliveryTimeMinutes != null
                      ? `Arriving in ${tracking.deliveryTimeMinutes} min`
                      : o.eta,
                }
              : o,
          ),
        );
        setActiveOrder((current) =>
          current && current.id === orderId
            ? {
                ...current,
                status: mapped.label,
                statusIndex: mapped.index,
                eta:
                  tracking.deliveryTimeMinutes != null
                    ? `Arriving in ${tracking.deliveryTimeMinutes} min`
                    : current.eta,
              }
            : current,
        );
        setTrackProgress(Math.min(TRACK_PROGRESS_CAP, (mapped.index + 1) / 5));

        if (mapped.index >= 4 || mapped.index < 0) {
          clearTrackTimer();
        }
      }
    } catch {
      // Do not fabricate progress when the tracking API fails — keep last known state.
    }
  }, [clearTrackTimer]);

  const applyLiveRider = useCallback((latitude: number, longitude: number) => {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
    setRiderInfo((prev) =>
      prev
        ? { ...prev, latitude, longitude }
        : { name: "Delivery partner", initial: "R", latitude, longitude, assigned: false },
    );
  }, []);

  const startTracking = useCallback(
    (orderId: string) => {
      trackingOrderId.current = orderId;
      setTrackProgress(0.06);
      setRiderInfo(null);
      setTrackingMap({ destination: null, store: null });
      clearTrackTimer();
      void pollTracking(orderId);
      const socket = getSocket();
      const onGps = (payload: { orderId?: string; latitude?: number; longitude?: number }) => {
        if (payload?.orderId && payload.orderId !== trackingOrderId.current) return;
        applyLiveRider(Number(payload?.latitude), Number(payload?.longitude));
      };
      const onStatus = (payload: { orderId?: string }) => {
        if (payload?.orderId && payload.orderId !== trackingOrderId.current) return;
        if (trackingOrderId.current) void pollTracking(trackingOrderId.current);
      };
      const statusEvents = [
        "order.confirmed",
        "order.picking_started",
        "order.handed_over",
        "order.rider_accepted",
        "order.out_for_delivery",
        "order.arrived",
        "order.delivered",
        "order.cancelled",
      ] as const;
      if (socket) {
        const previous = trackingHandlersRef.current;
        if (previous) {
          socket.off("rider:location", previous.onGps);
          previous.statusEvents.forEach((event) => socket.off(event, previous.onStatus));
        }
        trackingHandlersRef.current = { onGps, onStatus, statusEvents };
        socket.emit("subscribe:order", orderId);
        socket.on("rider:location", onGps);
        statusEvents.forEach((event) => socket.on(event, onStatus));
      }
      trackTimer.current = setInterval(() => {
        // Intentional live tracking — pause while the tab is hidden so idle
        // background tabs do not hammer GET /orders/:id/tracking every tick.
        if (typeof document !== "undefined" && document.hidden) return;
        const order = ordersRef.current.find((o) => o.id === trackingOrderId.current);
        if (!order || order.statusIndex < 0 || order.statusIndex >= 4) return;
        void pollTracking(trackingOrderId.current!);
      }, TRACK_TICK_MS);
    },
    [applyLiveRider, clearTrackTimer, pollTracking],
  );

  const resetTracking = useCallback(() => {
    const socket = getSocket();
    const orderId = trackingOrderId.current;
    if (socket && orderId) {
      socket.emit("unsubscribe:order", orderId);
      const handlers = trackingHandlersRef.current;
      if (handlers) {
        socket.off("rider:location", handlers.onGps);
        handlers.statusEvents.forEach((event) => socket.off(event, handlers.onStatus));
        trackingHandlersRef.current = null;
      }
    }
    clearTrackTimer();
    trackingOrderId.current = null;
    setTrackingMap({ destination: null, store: null });
    setRiderInfo(null);
  }, [clearTrackTimer]);
  useEffect(() => clearTrackTimer, [clearTrackTimer]);

  return (
    <OrdersContext.Provider
      value={{
        orders,
        activeOrder,
        loading,
        orderDetailLoading,
        placeOrder,
        cancelOrder,
        reorder,
        rateOrder,
        getOrder,
        fetchOrderById,
        refreshOrder,
        trackProgress,
        etaSecs,
        riderInfo,
        trackingMap,
        startTracking,
        resetTracking,
        applyLiveRider,
        refreshActiveOrder,
      }}
    >
      {children}
    </OrdersContext.Provider>
  );
}

export function useOrders(): OrdersContextValue {
  const ctx = useContext(OrdersContext);
  if (!ctx) throw new Error("useOrders must be used within an OrdersProvider");
  return ctx;
}

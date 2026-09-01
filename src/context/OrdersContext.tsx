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
import { formatOrderDate, generateTxnId } from "@/lib/orders";
import {
  TRACK_PROGRESS_CAP,
  TRACK_PROGRESS_STEP,
  TRACK_TICK_MS,
} from "@/lib/constants";
import { orderService } from "@/services/orderService";
import type { ApiOrder } from "@/services/orderService";
import { getToken, onAuthChange } from "@/services/session";
import type { Order, PaymentMethod } from "@/types";
import { useAddresses } from "./AddressContext";
import { useAuth } from "./AuthContext";
import { useCart } from "./CartContext";
import { useCheckout } from "./CheckoutContext";
import { useUI } from "./UIContext";
import { useWallet } from "./WalletContext";
import { useAccountReset } from "./AccountResetContext";

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  upi: "UPI",
  card: "Card",
  netbanking: "Netbanking",
  cod: "Cash on Delivery",
};

const STATUS_MAP: Record<string, { label: Order["status"]; index: number }> = {
  pending: { label: "Placed", index: 0 },
  confirmed: { label: "Confirmed", index: 1 },
  "getting-packed": { label: "Packed", index: 2 },
  "on-the-way": { label: "Out for delivery", index: 3 },
  arrived: { label: "Out for delivery", index: 3 },
  delivered: { label: "Delivered", index: 4 },
  cancelled: { label: "Cancelled", index: -1 },
};

function toLocalOrder(raw: ApiOrder, profile: { name: string }): Order {
  const mapped = STATUS_MAP[raw.status?.toLowerCase()] ?? { label: "Placed" as const, index: 0 };
  const sub = raw.subtotal ?? raw.items?.reduce((s, i) => s + i.price * i.quantity, 0) ?? 0;
  const addr = raw.address;
  return {
    id: raw._id,
    date: formatOrderDate(raw.createdAt),
    status: mapped.label,
    statusIndex: mapped.index,
    eta: raw.tracking?.etaMin ? `Arriving in ${raw.tracking.etaMin} min` : "Processing",
    delivery: raw.deliveryFee ?? 0,
    discount: raw.discount ?? 0,
    sub,
    total: raw.total ?? sub,
    payment: raw.paymentMethodType ?? "UPI",
    addr: {
      type: "Home",
      name: profile.name,
      line: [addr?.line1, addr?.line2].filter(Boolean).join(", ") || "",
      area: [addr?.city, addr?.state, addr?.pincode].filter(Boolean).join(", ") || "",
    },
    items: (raw.items ?? []).map((it) => ({
      name: it.name ?? it.productId,
      emoji: "🛒",
      bg: "#f5f5f5",
      qty: it.quantity,
      variant: "1 unit",
      price: it.price,
    })),
  };
}

interface OrdersContextValue {
  orders: Order[];
  loading: boolean;
  placeOrder: () => Promise<string>;
  cancelOrder: (orderId: string) => Promise<void>;
  reorder: (orderId: string) => void;
  getOrder: (orderId: string) => Order | undefined;
  trackProgress: number;
  etaSecs: number;
  startTracking: (orderId: string) => void;
  resetTracking: () => void;
}

const OrdersContext = createContext<OrdersContextValue | null>(null);

export function OrdersProvider({ children }: { children: ReactNode }) {
  const { showToast } = useUI();
  const { lines, totals, clearCart, addToCart } = useCart();
  const { addresses, selectedAddr } = useAddresses();
  const { profile } = useAuth();
  const { debitForOrder } = useWallet();
  const { paymentMethod, setPayTxn } = useCheckout();
  const { resetToken } = useAccountReset();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [trackProgress, setTrackProgress] = useState(0.34);
  const etaSecs = Math.max(0, Math.round((1 - trackProgress) * 720));
  const trackTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const trackingOrderId = useRef<string | null>(null);
  const ordersRef = useRef(orders);
  useEffect(() => { ordersRef.current = orders; }, [orders]);

  // A fresh signup starts with no order history.
  const [handledResetToken, setHandledResetToken] = useState(resetToken);
  if (resetToken !== handledResetToken) {
    setHandledResetToken(resetToken);
    setOrders([]);
  }

  // Load real orders from selorg-service when signed in.
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!getToken()) {
        setOrders([]);
        return;
      }
      setLoading(true);
      try {
        const raw = await orderService.listOrders({ limit: 50 });
        if (!cancelled) {
          setOrders(raw.map((o) => toLocalOrder(o, { name: profile.name })));
        }
      } catch {
        // keep whatever was shown; toast only on explicit refreshes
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.name]);

  const getOrder = useCallback(
    (orderId: string) => orders.find((o) => o.id === orderId),
    [orders],
  );

  const placeOrder = useCallback(async (): Promise<string> => {
    const address = addresses.find((a) => a.id === selectedAddr);
    const methodLabel = PAYMENT_LABELS[paymentMethod];
    const paymentLabel =
      totals.walletUsed > 0
        ? totals.grand > 0
          ? `Wallet + ${methodLabel}`
          : "Selorg Wallet"
        : methodLabel;

    // Map cart lines to API items (requires real product IDs in cart).
    const apiItems = lines.map((l) => ({
      productId: l.product.id,
      variantId: undefined as string | undefined,
      quantity: l.qty,
    }));

    const payType = (
      { upi: "upi", card: "card", netbanking: "digital", cod: "cash" } as Record<string, string>
    )[paymentMethod] ?? "upi";

    // Try to place order via API (requires auth + real product IDs).
    if (getToken() && address && apiItems.length > 0) {
      try {
        const raw = await orderService.createOrder({
          items: apiItems,
          addressId: address.id,
          paymentMethodType: payType as "card" | "upi" | "cash" | "wallet" | "digital",
          couponCode: totals.couponAmt > 0 ? undefined : undefined,
          customerName: profile.name || undefined,
        });
        const order = toLocalOrder(raw, { name: profile.name });
        setOrders((prev) => [order, ...prev]);
        if (totals.walletUsed > 0) debitForOrder(totals.walletUsed, `Paid for order #${order.id}`);
        clearCart();
        setPayTxn(generateTxnId());
        return order.id;
      } catch (err) {
        // Fall through to local placement if API fails (guest or bad product IDs)
        console.warn("[orders] API placement failed, falling back to local:", err);
      }
    }

    // Local fallback (guests / products not in backend catalog yet)
    const localId = `LOCAL-${Date.now()}`;
    const localOrder: Order = {
      id: localId,
      date: formatOrderDate(),
      status: "Confirmed",
      statusIndex: 1,
      eta: "Arriving in 12 min",
      delivery: totals.delivery,
      discount: totals.discount + totals.couponAmt,
      sub: totals.sub,
      total: totals.grand,
      payment: paymentLabel,
      walletUsed: totals.walletUsed,
      addr: address
        ? { type: address.type, name: profile.name, line: address.line, area: address.area }
        : { type: "Home", name: profile.name, line: "", area: "" },
      items: lines.map((l) => ({
        name: l.product.name,
        emoji: "🛒",
        bg: l.product.bg,
        qty: l.qty,
        variant: l.variant.label,
        price: l.variant.price,
        photo: l.product.photo,
      })),
    };
    setOrders((prev) => [localOrder, ...prev]);
    if (totals.walletUsed > 0) debitForOrder(totals.walletUsed, `Paid for order #${localId}`);
    clearCart();
    setPayTxn(generateTxnId());
    return localId;
  }, [
    addresses, clearCart, debitForOrder, lines, paymentMethod,
    profile.name, selectedAddr, setPayTxn, totals,
  ]);

  const cancelOrder = useCallback(async (orderId: string) => {
    // Optimistic update
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: "Cancelled" as const, statusIndex: -1 } : o,
      ),
    );
    try {
      if (getToken() && !orderId.startsWith("LOCAL-")) {
        await orderService.cancelOrder(orderId);
      }
      showToast("Order cancelled");
    } catch {
      showToast("Could not cancel order");
      // Revert optimistic update
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status: "Confirmed" as const, statusIndex: 1 } : o,
        ),
      );
    }
  }, [showToast]);

  const reorder = useCallback(
    (orderId: string) => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;
      order.items.forEach((item) => {
        // Re-add items by name as a best-effort — works when product ID matches
        addToCart(item.name);
      });
      showToast("Items added to cart");
    },
    [addToCart, orders, showToast],
  );

  const clearTrackTimer = useCallback(() => {
    if (trackTimer.current) { clearInterval(trackTimer.current); trackTimer.current = null; }
  }, []);

  const startTracking = useCallback((orderId: string) => {
    trackingOrderId.current = orderId;
    setTrackProgress(0.06);
    clearTrackTimer();
    trackTimer.current = setInterval(() => {
      const order = ordersRef.current.find((o) => o.id === trackingOrderId.current);
      if (!order || order.statusIndex < 0 || order.statusIndex >= 4) return;
      setTrackProgress((p) => Math.min(TRACK_PROGRESS_CAP, p + TRACK_PROGRESS_STEP));
    }, TRACK_TICK_MS);
  }, [clearTrackTimer]);

  const resetTracking = useCallback(() => { clearTrackTimer(); }, [clearTrackTimer]);
  useEffect(() => clearTrackTimer, [clearTrackTimer]);

  return (
    <OrdersContext.Provider
      value={{ orders, loading, placeOrder, cancelOrder, reorder, getOrder, trackProgress, etaSecs, startTracking, resetTracking }}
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

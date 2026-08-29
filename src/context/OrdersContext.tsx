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
import { formatOrderDate, generateOrderId, generateTxnId } from "@/lib/orders";
import { PRODUCTS } from "@/lib/data/catalog";
import { SEED_ORDERS } from "@/lib/data/seed";
import {
  TRACK_PROGRESS_CAP,
  TRACK_PROGRESS_STEP,
  TRACK_TICK_MS,
} from "@/lib/constants";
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

interface OrdersContextValue {
  orders: Order[];
  placeOrder: () => string;
  cancelOrder: (orderId: string) => void;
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

  const [orders, setOrders] = useState<Order[]>(SEED_ORDERS);
  const [trackProgress, setTrackProgress] = useState(0.34);
  const etaSecs = Math.max(0, Math.round((1 - trackProgress) * 720));
  const trackTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const trackingOrderId = useRef<string | null>(null);
  const ordersRef = useRef(orders);
  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  // A fresh signup starts with no order history.
  const [handledResetToken, setHandledResetToken] = useState(resetToken);
  if (resetToken !== handledResetToken) {
    setHandledResetToken(resetToken);
    setOrders([]);
  }

  const getOrder = useCallback(
    (orderId: string) => orders.find((o) => o.id === orderId),
    [orders],
  );

  const placeOrder = useCallback((): string => {
    const id = generateOrderId();
    const address = addresses.find((a) => a.id === selectedAddr);
    const methodLabel = PAYMENT_LABELS[paymentMethod];
    const paymentLabel =
      totals.walletUsed > 0
        ? totals.grand > 0
          ? `Wallet + ${methodLabel}`
          : "Selorg Wallet"
        : methodLabel;

    const order: Order = {
      id,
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
        ? {
            type: address.type,
            name: profile.name,
            line: address.line,
            area: address.area,
          }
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

    setOrders((prev) => [order, ...prev]);

    if (totals.walletUsed > 0) {
      debitForOrder(totals.walletUsed, `Paid for order #${id}`);
    }

    clearCart();
    setPayTxn(generateTxnId());

    return id;
  }, [
    addresses,
    clearCart,
    debitForOrder,
    lines,
    paymentMethod,
    profile.name,
    selectedAddr,
    setPayTxn,
    totals,
  ]);

  const cancelOrder = useCallback(
    (orderId: string) => {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status: "Cancelled", statusIndex: -1 } : o,
        ),
      );
      showToast("Order cancelled");
    },
    [showToast],
  );

  const reorder = useCallback(
    (orderId: string) => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;
      order.items.forEach((item) => {
        const product = PRODUCTS.find((p) => p.name === item.name);
        if (!product) return;
        for (let i = 0; i < item.qty; i++) addToCart(product.id);
      });
      showToast("Items added to cart");
    },
    [addToCart, orders, showToast],
  );

  const clearTrackTimer = useCallback(() => {
    if (trackTimer.current) {
      clearInterval(trackTimer.current);
      trackTimer.current = null;
    }
  }, []);

  const startTracking = useCallback(
    (orderId: string) => {
      trackingOrderId.current = orderId;
      setTrackProgress(0.06);
      clearTrackTimer();
      trackTimer.current = setInterval(() => {
        const order = ordersRef.current.find((o) => o.id === trackingOrderId.current);
        if (!order || order.statusIndex < 0 || order.statusIndex >= 4) return;
        setTrackProgress((p) => Math.min(TRACK_PROGRESS_CAP, p + TRACK_PROGRESS_STEP));
      }, TRACK_TICK_MS);
    },
    [clearTrackTimer],
  );

  const resetTracking = useCallback(() => {
    clearTrackTimer();
  }, [clearTrackTimer]);

  useEffect(() => clearTrackTimer, [clearTrackTimer]);

  return (
    <OrdersContext.Provider
      value={{
        orders,
        placeOrder,
        cancelOrder,
        reorder,
        getOrder,
        trackProgress,
        etaSecs,
        startTracking,
        resetTracking,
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

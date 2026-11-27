"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import {
  openPaynimoCheckout,
  paymentService,
  pollUntilPaymentSettled,
} from "@/services/paymentService";
import { onPaynimoResponse } from "@/lib/paynimo";
import { roundInr } from "@/lib/money";
import { friendlyGatewayError, parseReturnUrl } from "@/lib/worldline";
import type {
  DeliverySlotId,
  PayStep,
  PaymentMethod,
  ReceiverInfo,
} from "@/types";

const INITIAL_RECEIVER: ReceiverInfo = { name: "", phone: "", note: "" };

interface CheckoutContextValue {
  slot: DeliverySlotId;
  setSlot: (slot: DeliverySlotId) => void;
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;
  receiver: ReceiverInfo;
  setReceiverField: (field: keyof ReceiverInfo, value: string) => void;
  payStep: PayStep;
  payError: string;
  payTxn: string;
  pendingGatewayTxnId: string | null;
  retryPayment: () => void;
  cancelPayment: () => void;
  resetPayStep: () => void;
  setPayTxn: (txn: string) => void;
  runRealGatewaySession: (orderId: string, expectedAmount?: number) => Promise<void>;
  completeGatewayReturn: (orderId: string, returnUrl: string) => Promise<"paid" | "failed" | "pending">;
  abortGatewayPayment: (orderId: string) => Promise<void>;
  pollPaymentStatus: (orderId: string) => Promise<"paid" | "pending" | "failed">;
  /** Set when Paynimo finishes in-page (card Next must not leave for the API host). */
  clientGatewayStatus: "paid" | "failed" | "cancelled" | null;
  deliveryTip: number;
  setDeliveryTip: (amount: number) => void;
}

const CheckoutContext = createContext<CheckoutContextValue | null>(null);

export function CheckoutProvider({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<DeliverySlotId>("now");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [receiver, setReceiver] = useState<ReceiverInfo>(INITIAL_RECEIVER);
  const [payStep, setPayStep] = useState<PayStep>("processing");
  const [payError, setPayError] = useState("");
  const [payTxn, setPayTxn] = useState("");
  const [pendingGatewayTxnId, setPendingGatewayTxnId] = useState<string | null>(null);
  const [clientGatewayStatus, setClientGatewayStatus] = useState<"paid" | "failed" | "cancelled" | null>(null);
  const [deliveryTip, setDeliveryTipState] = useState(0);
  const setDeliveryTip = useCallback((amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0) {
      setDeliveryTipState(0);
      return;
    }
    setDeliveryTipState(Math.min(500, Math.round(amount)));
  }, []);

  const setReceiverField = useCallback((field: keyof ReceiverInfo, value: string) => {
    setReceiver((s) => ({ ...s, [field]: value }));
  }, []);

  const retryPayment = useCallback(() => {
    setPayStep("processing");
    setPayError("");
    setPendingGatewayTxnId(null);
    setClientGatewayStatus(null);
  }, []);

  const cancelPayment = useCallback(() => {
    setPayStep("processing");
    setPayError("");
    setPendingGatewayTxnId(null);
    setClientGatewayStatus(null);
  }, []);

  const resetPayStep = useCallback(() => {
    setPayStep("processing");
    setPayError("");
    setPendingGatewayTxnId(null);
    setClientGatewayStatus(null);
  }, []);

  const runRealGatewaySession = useCallback(async (orderId: string, expectedAmount?: number) => {
    setPayError("");
    setPayStep("processing");
    let unsubResponse: (() => void) | null = null;
    try {
      // Always open Paynimo with `all` on web. Scoping to UPI/cards/netBanking alone
      // often renders an empty instrument list when the merchant scheme isn't set up
      // for that single mode — shopper still picked a preferred method on checkout.
      const session = await paymentService.createOrderPaymentSession(orderId, {
        paymentMode: "all",
      });
      setPendingGatewayTxnId(session.txnId);
      setPayTxn(session.txnId);
      setClientGatewayStatus(null);
      const gatewayAmount = Number(session.sessionPayload.consumerData.totalAmount);
      if (
        expectedAmount != null &&
        (!Number.isFinite(gatewayAmount) || roundInr(gatewayAmount) !== roundInr(expectedAmount))
      ) {
        throw new Error(
          "The payment amount doesn't match this order. Go back and review your cart before paying.",
        );
      }
      unsubResponse = onPaynimoResponse((res) => {
        unsubResponse?.();
        unsubResponse = null;
        const code = String(
          (res.paymentMethod as { paymentTransaction?: { statusCode?: string } } | undefined)
            ?.paymentTransaction?.statusCode || "",
        ).trim();
        void (async () => {
          if (code === "0392") {
            setPayError("You cancelled the payment. No amount has been charged.");
            setClientGatewayStatus("cancelled");
            return;
          }
          try {
            await paymentService.completePayment(orderId, session.txnId, res);
          } catch {
            /* status poll is the source of truth */
          }
          const result = await pollUntilPaymentSettled(orderId);
          if (result === "paid") {
            setPendingGatewayTxnId(null);
            setClientGatewayStatus("paid");
            return;
          }
          setPayError("Payment was not completed. Please try again.");
          setPayStep("failed");
          setClientGatewayStatus("failed");
        })();
      });
      await openPaynimoCheckout(session);
      // Bank page may still redirect via returnUrl. The in-page handler covers card Next.
    } catch (err) {
      unsubResponse?.();
      setPayError(
        friendlyGatewayError(err),
      );
      setPayStep("failed");
    }
  }, []);

  const completeGatewayReturn = useCallback(async (orderId: string, returnUrl: string) => {
    setPayStep("processing");
    setPayError("");
    try {
      const response = parseReturnUrl(returnUrl);
      await paymentService.completePayment(orderId, pendingGatewayTxnId ?? "", response);
      const result = await pollUntilPaymentSettled(orderId);
      if (result === "paid") {
        setPayStep("processing");
        setPendingGatewayTxnId(null);
        return "paid" as const;
      }
      if (result === "failed") {
        setPayError("Payment was not completed. Please try again.");
        setPayStep("failed");
        return "failed" as const;
      }
      return "pending" as const;
    } catch (err) {
      setPayError(err instanceof Error ? err.message : "Could not verify payment status");
      setPayStep("failed");
      return "failed" as const;
    }
  }, [pendingGatewayTxnId]);

  const abortGatewayPayment = useCallback(async (orderId: string) => {
    if (pendingGatewayTxnId) {
      try {
        await paymentService.abortPayment(orderId, pendingGatewayTxnId, "user_cancelled");
      } catch {
        /* best effort */
      }
    }
    setPendingGatewayTxnId(null);
    setPayStep("failed");
    setPayError("Payment was cancelled.");
  }, [pendingGatewayTxnId]);

  const pollPaymentStatus = useCallback(async (orderId: string) => {
    try {
      const result = await pollUntilPaymentSettled(orderId);
      if (result === "paid") {
        setPayStep("processing");
        setPendingGatewayTxnId(null);
        return "paid" as const;
      }
      if (result === "failed") {
        const status = await paymentService.getPaymentStatus(orderId);
        const msg = status.latestPayment?.statusMessage || "Payment failed";
        const st = String(status.latestPayment?.status || "").toLowerCase();
        setPayError(
          st === "cancelled" || /cancel/i.test(msg)
            ? "You cancelled the payment. No amount has been charged."
            : msg,
        );
        setPayStep("failed");
        return "failed" as const;
      }
      return "pending" as const;
    } catch (err) {
      setPayError(err instanceof Error ? err.message : "Could not verify payment status");
      setPayStep("failed");
      return "failed" as const;
    }
  }, []);

  return (
    <CheckoutContext.Provider
      value={{
        slot,
        setSlot,
        paymentMethod,
        setPaymentMethod,
        receiver,
        setReceiverField,
        payStep,
        payError,
        payTxn,
        pendingGatewayTxnId,
        retryPayment,
        cancelPayment,
        resetPayStep,
        setPayTxn,
        runRealGatewaySession,
        completeGatewayReturn,
        abortGatewayPayment,
        pollPaymentStatus,
        clientGatewayStatus,
        deliveryTip,
        setDeliveryTip,
      }}
    >
      {children}
    </CheckoutContext.Provider>
  );
}

export function useCheckout(): CheckoutContextValue {
  const ctx = useContext(CheckoutContext);
  if (!ctx) throw new Error("useCheckout must be used within a CheckoutProvider");
  return ctx;
}

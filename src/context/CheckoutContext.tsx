"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import {
  beginPaymentProcessing,
  confirmPaymentOtp as confirmPaymentOtpService,
  validatePaymentForm,
} from "@/services/paymentService.mock";
import {
  openPaynimoCheckout,
  paymentService,
  pollUntilPaymentSettled,
} from "@/services/paymentService";
import { parseReturnUrl } from "@/lib/worldline";
import type {
  DeliverySlotId,
  PayFormState,
  PayStep,
  PaymentMethod,
  ReceiverInfo,
} from "@/types";

const INITIAL_PAY_FORM: PayFormState = {
  vpa: "",
  upiApp: "",
  cardNo: "",
  exp: "",
  cvv: "",
  cardName: "",
  bank: "",
  otp: "",
};

const INITIAL_RECEIVER: ReceiverInfo = { name: "", phone: "", note: "" };

interface CheckoutContextValue {
  slot: DeliverySlotId;
  setSlot: (slot: DeliverySlotId) => void;
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;
  receiver: ReceiverInfo;
  setReceiverField: (field: keyof ReceiverInfo, value: string) => void;
  payForm: PayFormState;
  setPayField: (field: keyof PayFormState, value: string) => void;
  payStep: PayStep;
  payError: string;
  payTxn: string;
  pendingGatewayTxnId: string | null;
  submitPayment: () => Promise<void>;
  confirmPayOtp: () => Promise<boolean>;
  retryPayment: () => void;
  cancelPayment: () => void;
  resetPayStep: () => void;
  setPayTxn: (txn: string) => void;
  runRealGatewaySession: (orderId: string) => Promise<void>;
  completeGatewayReturn: (orderId: string, returnUrl: string) => Promise<"paid" | "failed" | "pending">;
  abortGatewayPayment: (orderId: string) => Promise<void>;
  pollPaymentStatus: (orderId: string) => Promise<"paid" | "pending" | "failed">;
}

const CheckoutContext = createContext<CheckoutContextValue | null>(null);

export function CheckoutProvider({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<DeliverySlotId>("now");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [receiver, setReceiver] = useState<ReceiverInfo>(INITIAL_RECEIVER);
  const [payForm, setPayForm] = useState<PayFormState>(INITIAL_PAY_FORM);
  const [payStep, setPayStep] = useState<PayStep>("details");
  const [payError, setPayError] = useState("");
  const [payTxn, setPayTxn] = useState("");
  const [pendingGatewayTxnId, setPendingGatewayTxnId] = useState<string | null>(null);

  const setReceiverField = useCallback((field: keyof ReceiverInfo, value: string) => {
    setReceiver((s) => ({ ...s, [field]: value }));
  }, []);

  const setPayField = useCallback((field: keyof PayFormState, value: string) => {
    setPayForm((s) => ({ ...s, [field]: value }));
  }, []);

  const submitPayment = useCallback(async () => {
    const result = validatePaymentForm(paymentMethod, payForm);
    if (!result.ok) {
      setPayError(result.error ?? "Something went wrong");
      return;
    }
    setPayError("");
    setPayStep("processing");
    await beginPaymentProcessing();
    setPayForm((s) => ({ ...s, otp: "" }));
    setPayStep("otp");
  }, [payForm, paymentMethod]);

  const confirmPayOtp = useCallback(async (): Promise<boolean> => {
    setPayStep("processing");
    const result = await confirmPaymentOtpService(payForm.otp);
    if (!result.success) {
      setPayError(result.error ?? "Payment failed");
      setPayStep("failed");
      return false;
    }
    return true;
  }, [payForm.otp]);

  const retryPayment = useCallback(() => {
    setPayStep("details");
    setPayForm((s) => ({ ...s, otp: "" }));
    setPayError("");
    setPendingGatewayTxnId(null);
  }, []);

  const cancelPayment = useCallback(() => {
    setPayStep("details");
    setPayError("");
    setPendingGatewayTxnId(null);
  }, []);

  const resetPayStep = useCallback(() => {
    setPayStep("details");
    setPayError("");
    setPayForm(INITIAL_PAY_FORM);
    setPendingGatewayTxnId(null);
  }, []);

  const runRealGatewaySession = useCallback(async (orderId: string) => {
    setPayError("");
    setPayStep("processing");
    try {
      const session = await paymentService.createOrderPaymentSession(orderId);
      setPendingGatewayTxnId(session.txnId);
      await openPaynimoCheckout(session);
      // Success navigates away via Paynimo returnUrl — no resolve here.
    } catch (err) {
      setPayError(
        err instanceof Error
          ? err.message
          : "Could not start the payment. Please try again.",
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
        setPayStep("details");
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
        setPayStep("details");
        setPendingGatewayTxnId(null);
        return "paid" as const;
      }
      if (result === "failed") {
        const status = await paymentService.getPaymentStatus(orderId);
        setPayError(status.latestPayment?.statusMessage || "Payment failed");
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
        payForm,
        setPayField,
        payStep,
        payError,
        payTxn,
        pendingGatewayTxnId,
        submitPayment,
        confirmPayOtp,
        retryPayment,
        cancelPayment,
        resetPayStep,
        setPayTxn,
        runRealGatewaySession,
        completeGatewayReturn,
        abortGatewayPayment,
        pollPaymentStatus,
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

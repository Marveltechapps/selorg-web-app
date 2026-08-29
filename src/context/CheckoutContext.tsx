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
} from "@/services/paymentService";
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
  submitPayment: () => Promise<void>;
  confirmPayOtp: () => Promise<boolean>;
  retryPayment: () => void;
  cancelPayment: () => void;
  resetPayStep: () => void;
  setPayTxn: (txn: string) => void;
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
  }, []);

  const cancelPayment = useCallback(() => {
    setPayStep("details");
    setPayError("");
  }, []);

  const resetPayStep = useCallback(() => {
    setPayStep("details");
    setPayError("");
    setPayForm(INITIAL_PAY_FORM);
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
        submitPayment,
        confirmPayOtp,
        retryPayment,
        cancelPayment,
        resetPayStep,
        setPayTxn,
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

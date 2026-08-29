"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import * as walletService from "@/services/walletService";
import {
  beginTopupProcessing,
  confirmTopupOtp as confirmTopupOtpService,
  validateTopupForm,
} from "@/services/walletService.mock";
import { getToken, onAuthChange } from "@/services/session";
import { WALLET_MAX_TOPUP, WALLET_MIN_TOPUP } from "@/lib/constants";
import { SEED_WALLET_BALANCE, SEED_WALLET_TXNS } from "@/lib/data/seed";
import type { TopupMethod, TopupStep, WalletState, WalletTransaction } from "@/types";
import { useUI } from "./UIContext";

interface WalletContextValue {
  wallet: WalletState;
  toggleWalletCheckout: () => void;
  toggleAutoTopup: () => void;
  debitForOrder: (amount: number, label: string) => void;
  // top-up flow
  walletTopup: string;
  setWalletTopup: (value: string) => void;
  topupStep: TopupStep;
  topupMethod: TopupMethod;
  setTopupMethod: (method: TopupMethod) => void;
  topupVpa: string;
  setTopupVpa: (v: string) => void;
  topupCard: string;
  setTopupCard: (v: string) => void;
  topupOtp: string;
  setTopupOtp: (v: string) => void;
  topupError: string;
  topupRef: string;
  startTopup: () => void;
  submitTopup: () => Promise<void>;
  confirmTopupOtp: () => Promise<void>;
  retryTopup: () => void;
  closeTopup: () => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const { showToast, openModal, closeModal } = useUI();
  const [balance, setBalance] = useState(SEED_WALLET_BALANCE);
  const [txns, setTxns] = useState<WalletTransaction[]>(SEED_WALLET_TXNS);
  const [autoTopup, setAutoTopup] = useState(false);
  const [useAtCheckout, setUseAtCheckout] = useState(false);

  const [walletTopup, setWalletTopup] = useState("");
  const [topupStep, setTopupStep] = useState<TopupStep>("method");
  const [topupMethod, setTopupMethod] = useState<TopupMethod>("upi");
  const [topupVpa, setTopupVpa] = useState("");
  const [topupCard, setTopupCard] = useState("");
  const [topupOtp, setTopupOtp] = useState("");
  const [topupError, setTopupError] = useState("");
  const [topupRef, setTopupRef] = useState("");
  const [topupAmt, setTopupAmt] = useState(0);

  // Load the real wallet when signed in; guests see local demo data only.
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!getToken()) return;
      try {
        const [bal, transactions] = await Promise.all([
          walletService.getBalance(),
          walletService.getTransactions(),
        ]);
        if (cancelled) return;
        setBalance(bal.balance);
        setTxns(transactions);
      } catch {
        /* keep whatever was already shown */
      }
    };
    load();
    const unsubscribe = onAuthChange(load);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const toggleWalletCheckout = useCallback(() => {
    if (!balance) {
      showToast("Your wallet balance is empty");
      return;
    }
    setUseAtCheckout((s) => !s);
  }, [balance, showToast]);

  const toggleAutoTopup = useCallback(() => {
    setAutoTopup((s) => {
      const next = !s;
      showToast(next ? "Auto top-up on · ₹500 when below ₹100" : "Auto top-up off");
      return next;
    });
  }, [showToast]);

  /** Debits the wallet for a placed order and turns "use wallet at checkout" back off, matching source. */
  const debitForOrder = useCallback((amount: number, label: string) => {
    if (amount <= 0) return;
    setBalance((b) => Math.max(0, b - amount));
    setTxns((prev) => [
      { id: `w${Date.now()}`, label, when: "Just now", amt: amount, type: "debit" },
      ...prev,
    ]);
    setUseAtCheckout(false);
  }, []);

  const startTopup = useCallback(() => {
    const amt = parseInt(walletTopup, 10);
    if (!amt || amt < WALLET_MIN_TOPUP) {
      showToast(`Enter an amount of ₹${WALLET_MIN_TOPUP} or more`);
      return;
    }
    if (amt > WALLET_MAX_TOPUP) {
      showToast(`Maximum top-up is ₹${WALLET_MAX_TOPUP.toLocaleString("en-IN")} per transaction`);
      return;
    }
    setTopupAmt(amt);
    setTopupStep("method");
    setTopupError("");
    openModal({ type: "walletTopup" });
  }, [openModal, showToast, walletTopup]);

  /** Signed-in users are handed off to the real Worldline/Paynimo hosted
   *  checkout — the wallet is only credited once the gateway confirms payment
   *  on its return URL. Guests (no account, no server wallet) keep the local
   *  demo simulation so the flow is still explorable without signing in. */
  const submitTopup = useCallback(async () => {
    if (getToken()) {
      setTopupError("");
      setTopupStep("processing");
      try {
        const session = await walletService.initiateTopUp(topupAmt);
        if (session.redirectUrl) {
          window.location.href = session.redirectUrl;
          return;
        }
        setTopupError("Could not start the payment. Please try again.");
        setTopupStep("failed");
      } catch (err) {
        setTopupError(err instanceof Error ? err.message : "Could not start the payment.");
        setTopupStep("failed");
      }
      return;
    }

    const result = validateTopupForm(topupMethod, topupVpa, topupCard);
    if (!result.ok) {
      setTopupError(result.error ?? "Something went wrong");
      return;
    }
    setTopupError("");
    setTopupStep("processing");
    await beginTopupProcessing();
    setTopupOtp("");
    setTopupStep("otp");
  }, [topupAmt, topupCard, topupMethod, topupVpa]);

  const confirmTopupOtp = useCallback(async () => {
    setTopupStep("processing");
    const result = await confirmTopupOtpService(topupOtp);
    if (!result.success) {
      setTopupError(result.error ?? "Top-up failed");
      setTopupStep("failed");
      return;
    }
    setBalance((b) => b + topupAmt);
    const methodLabel =
      topupMethod === "upi" ? "UPI" : topupMethod === "card" ? "Card" : "Netbanking";
    setTxns((prev) => [
      {
        id: `w${Date.now()}`,
        label: `Money added via ${methodLabel}`,
        when: "Just now",
        amt: topupAmt,
        type: "credit",
      },
      ...prev,
    ]);
    setTopupRef(`TXN${String(Date.now()).slice(-10)}`);
    setTopupStep("success");
  }, [topupAmt, topupMethod, topupOtp]);

  const retryTopup = useCallback(() => {
    setTopupStep("method");
    setTopupOtp("");
    setTopupError("");
  }, []);

  const closeTopup = useCallback(() => {
    closeModal();
    setWalletTopup("");
    setTopupStep("method");
  }, [closeModal]);

  return (
    <WalletContext.Provider
      value={{
        wallet: { balance, autoTopup, useAtCheckout, txns },
        toggleWalletCheckout,
        toggleAutoTopup,
        debitForOrder,
        walletTopup,
        setWalletTopup,
        topupStep,
        topupMethod,
        setTopupMethod,
        topupVpa,
        setTopupVpa,
        topupCard,
        setTopupCard,
        topupOtp,
        setTopupOtp,
        topupError,
        topupRef,
        startTopup,
        submitTopup,
        confirmTopupOtp,
        retryTopup,
        closeTopup,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used within a WalletProvider");
  return ctx;
}

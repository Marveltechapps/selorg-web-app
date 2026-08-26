import { apiGet, apiPost } from "./api";
import type { WalletTransaction } from "@/types";

export interface WalletBalance {
  balance: number;
  pendingCredits: number;
  currency: string;
  isActive: boolean;
}

interface BackendTransaction {
  _id: string;
  type: "credit" | "debit";
  amount: number;
  description: string;
  createdAt: string;
}

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return `${days}d ago`;
}

function toTransaction(raw: BackendTransaction): WalletTransaction {
  return {
    id: raw._id,
    label: raw.description || (raw.type === "credit" ? "Money added" : "Payment"),
    when: timeAgo(raw.createdAt),
    amt: raw.amount,
    type: raw.type,
  };
}

export async function getBalance(): Promise<WalletBalance> {
  return apiGet<WalletBalance>("/wallet/balance");
}

export async function getTransactions(): Promise<WalletTransaction[]> {
  const raw = await apiGet<BackendTransaction[]>("/wallet/transactions?limit=50");
  return raw.map(toTransaction);
}

export interface TopUpSession {
  redirectUrl?: string;
  [key: string]: unknown;
}

/**
 * Starts a real Worldline/Paynimo hosted top-up session. selorg-service only
 * credits the wallet after the gateway confirms payment on its return URL —
 * there is no client-side "enter card + OTP" flow like the mock UI simulated,
 * so callers should redirect the browser to `redirectUrl` rather than trying
 * to confirm the top-up locally.
 */
export async function initiateTopUp(amount: number): Promise<TopUpSession> {
  return apiPost<TopUpSession>("/wallet/top-up/session", { amount, platform: "web" });
}

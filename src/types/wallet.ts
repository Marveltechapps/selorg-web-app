export type WalletTxnType = "credit" | "debit";

export interface WalletTransaction {
  id: string;
  label: string;
  when: string;
  amt: number;
  type: WalletTxnType;
}

export interface WalletState {
  balance: number;
  autoTopup: boolean;
  useAtCheckout: boolean;
  txns: WalletTransaction[];
}

export type TopupMethod = "upi" | "card" | "netbanking";
export type TopupStep =
  | "method"
  | "processing"
  | "otp"
  | "success"
  | "failed";

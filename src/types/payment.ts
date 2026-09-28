export type PaymentMethod = "upi" | "card" | "netbanking" | "wallet" | "cod";

/** Express (`now`) or a scheduled option id like `today:slot-1` / `tomorrow:slot-3`. */
export type DeliverySlotId = string;

export type DeliveryMode = "express" | "scheduled";

export interface DeliverySlotOption {
  id: DeliverySlotId;
  mode: DeliveryMode;
  slotId: string | null;
  title: string;
  sub: string;
  windowStart: string | null;
  windowEnd: string | null;
  surgeMultiplier?: number;
  available?: boolean;
}

export interface ReceiverInfo {
  name: string;
  phone: string;
  note: string;
}

export interface PayFormState {
  vpa: string;
  upiApp: string;
  cardNo: string;
  exp: string;
  cvv: string;
  cardName: string;
  bank: string;
  otp: string;
}

export type PayStep = "details" | "processing" | "failed";

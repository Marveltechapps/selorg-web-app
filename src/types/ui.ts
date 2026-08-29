export interface ToastState {
  id: number;
  message: string;
}

export type ModalKind =
  | { type: "address"; addressId?: string }
  | { type: "logout" }
  | { type: "deleteAddress"; addressId: string }
  | { type: "phoneOtp" }
  | { type: "walletTopup" }
  | null;

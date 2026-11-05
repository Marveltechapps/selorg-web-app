import { formatMoney } from "./money";

/** Server `GET /orders/:id/can-cancel` body. Missing fields mean "not allowed". */
export interface CancelEligibility {
  allowed?: boolean;
  canCancel?: boolean;
  reason?: string;
  cancellationFee?: number;
  isPastFreeWindow?: boolean;
}

export type CancelCheckStatus = "idle" | "loading" | "ready" | "error";

/** Fail closed. A missing or refused server answer never shows cancellation as allowed. */
export function isCancelAllowed(eligibility: CancelEligibility | null | undefined): boolean {
  if (!eligibility) return false;
  if (typeof eligibility.allowed === "boolean") return eligibility.allowed;
  if (typeof eligibility.canCancel === "boolean") return eligibility.canCancel;
  return false;
}

export function cancellationNotice(
  eligibility: CancelEligibility | null | undefined,
  status: CancelCheckStatus,
): string {
  if (status === "loading" || status === "idle") return "Checking whether this order can be cancelled…";
  if (status === "error" || !eligibility) {
    return "We couldn't confirm cancellation with the server, so cancellation stays unavailable.";
  }
  if (!isCancelAllowed(eligibility)) {
    return eligibility.reason || "This order can't be cancelled.";
  }
  const fee = Number(eligibility.cancellationFee || 0);
  if (Number.isFinite(fee) && fee > 0) {
    return `A cancellation fee of ${formatMoney(fee)} applies. The refund is the order total minus this fee.`;
  }
  if (eligibility.isPastFreeWindow) {
    return "The free cancellation window has ended. You can still cancel this order without a fee.";
  }
  return "You can cancel this order for free.";
}

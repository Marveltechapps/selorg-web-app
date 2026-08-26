import { PAYMENT_OTP_CODE, TOPUP_TIMINGS } from "@/lib/constants";
import { isValidCardNumber, isValidVpa } from "@/lib/validation";
import type { TopupMethod } from "@/types";

/**
 * Guest-only top-up simulation. Signed-in users go through the real
 * Worldline/Paynimo hosted checkout (see walletService.ts) — this file backs
 * the local demo flow for visitors who haven't signed in yet.
 */
export interface TopupValidationResult {
  ok: boolean;
  error?: string;
}

/** Mirrors source `submitTopup` — netbanking has no validation branch and always passes. */
export function validateTopupForm(
  method: TopupMethod,
  vpa: string,
  cardNo: string,
): TopupValidationResult {
  if (method === "upi") {
    if (!isValidVpa(vpa)) {
      return { ok: false, error: "Enter a valid UPI ID (e.g. name@okbank)" };
    }
    return { ok: true };
  }
  if (method === "card") {
    if (!isValidCardNumber(cardNo)) {
      return { ok: false, error: "Enter a valid 16-digit card number" };
    }
    return { ok: true };
  }
  return { ok: true };
}

export function beginTopupProcessing(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, TOPUP_TIMINGS.submitToOtpMs));
}

export function confirmTopupOtp(
  otp: string,
): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (otp === PAYMENT_OTP_CODE) {
        resolve({ success: true });
      } else {
        resolve({
          success: false,
          error: "Bank declined the transaction. No money was deducted.",
        });
      }
    }, TOPUP_TIMINGS.otpToCreditMs);
  });
}

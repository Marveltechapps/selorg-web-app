import { PAYMENT_OTP_CODE, PAYMENT_TIMINGS } from "@/lib/constants";
import {
  isValidCardNumber,
  isValidCvv,
  isValidExpiry,
  isValidVpa,
} from "@/lib/validation";
import type { PayFormState, PaymentMethod } from "@/types";

/**
 * Guest-only payment simulation. Signed-in users go through the real
 * Worldline/Paynimo gateway (see paymentService.ts) — this file backs the
 * local demo flow for visitors who haven't signed in yet, so checkout stays
 * explorable without an account.
 */
export interface PaymentValidationResult {
  ok: boolean;
  error?: string;
}

/** Mirrors source `submitPayment` validation branches. */
export function validatePaymentForm(
  method: PaymentMethod,
  form: PayFormState,
): PaymentValidationResult {
  if (method === "upi") {
    if (form.upiApp || isValidVpa(form.vpa)) return { ok: true };
    return {
      ok: false,
      error: "Enter a valid UPI ID (e.g. name@okbank) or pick an app",
    };
  }
  if (method === "card") {
    if (!isValidCardNumber(form.cardNo)) {
      return { ok: false, error: "Enter a valid 16-digit card number" };
    }
    if (!isValidExpiry(form.exp)) {
      return { ok: false, error: "Enter expiry as MM/YY" };
    }
    if (!isValidCvv(form.cvv)) {
      return { ok: false, error: "Enter the 3-digit CVV" };
    }
    if (!form.cardName.trim()) {
      return { ok: false, error: "Enter the name on the card" };
    }
    return { ok: true };
  }
  if (method === "netbanking") {
    if (!form.bank) {
      return { ok: false, error: "Select your bank to continue" };
    }
    return { ok: true };
  }
  return { ok: true };
}

/** Simulated gateway processing delay before the OTP prompt appears. */
export function beginPaymentProcessing(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, PAYMENT_TIMINGS.submitToOtpMs));
}

/** Simulated OTP-confirmation processing; resolves with success/failure against the fixed demo code. */
export function confirmPaymentOtp(
  otp: string,
): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (otp === PAYMENT_OTP_CODE) {
        resolve({ success: true });
      } else {
        resolve({
          success: false,
          error: "Authentication failed. The code you entered is incorrect.",
        });
      }
    }, PAYMENT_TIMINGS.otpToPlacedMs);
  });
}

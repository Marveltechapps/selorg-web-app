import { PHONE_CHANGE_OTP_CODE } from "@/lib/constants";
import { isValidAuthOtp, isValidPhone10 } from "@/lib/validation";

export interface AuthValidationResult {
  ok: boolean;
  error?: string;
}

export function validateSignupPhone(phone: string): AuthValidationResult {
  if (!isValidPhone10(phone)) {
    return { ok: false, error: "Enter a valid 10-digit mobile number" };
  }
  return { ok: true };
}

/** Login/signup OTP accepts any code of sufficient length — matches source `verifyOtp`. */
export function verifyAuthOtp(otp: string): boolean {
  return isValidAuthOtp(otp);
}

/** Profile phone-change re-verification requires the fixed demo code. */
export function verifyPhoneChangeOtp(otp: string): AuthValidationResult {
  if (otp !== PHONE_CHANGE_OTP_CODE) {
    return { ok: false, error: "Incorrect code. Please try again." };
  }
  return { ok: true };
}

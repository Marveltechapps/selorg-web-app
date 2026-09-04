"use client";

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { OtpInput } from "@/components/ui/OtpInput";
import { SignupStepper } from "./SignupStepper";

export function OtpStep() {
  const { auth, backToPhone, resendOtp, setOtp, verifyOtp, dialCode, otpError } = useAuth();

  const handleVerify = async () => {
    await verifyOtp();
  };

  const isEmail = auth.method === "email";

  return (
    <div className="animate-authStepIn">
      {auth.mode === "signup" ? <SignupStepper step={2} /> : null}
      <h2 className="font-sans text-[26px] font-extrabold tracking-[-0.5px]">
        {isEmail ? "Verify your email" : "Verify your number"}
      </h2>
      <p className="mb-[22px] mt-1.5 text-sm text-muted">
        Enter the 4-digit code sent to{" "}
        {isEmail ? auth.phone || "your email" : `${dialCode} ${auth.phone || "your number"}`}.
      </p>

      <OtpInput length={4} value={auth.otp} onChange={setOtp} error={otpError} autoFocus />

      <div className="mt-3 text-center text-[12.5px] text-muted">
        Didn&apos;t get it?{" "}
        <button
          type="button"
          onClick={resendOtp}
          disabled={auth.submitting}
          className="font-bold text-accent-dark disabled:opacity-50"
        >
          Resend OTP
        </button>
      </div>

      <Button
        onClick={() => void handleVerify()}
        disabled={auth.submitting || auth.otp.length < 4}
        className="mt-[22px] w-full"
      >
        {auth.submitting ? "Verifying…" : "Verify & continue"}
      </Button>

      <button
        type="button"
        onClick={backToPhone}
        disabled={auth.submitting}
        className="mt-3 w-full text-center text-[13px] font-bold text-accent-dark disabled:opacity-50"
      >
        {isEmail ? "Change email address" : "Change number"}
      </button>
    </div>
  );
}

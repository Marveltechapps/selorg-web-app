"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { OtpInput } from "@/components/ui/OtpInput";

export function OtpStep() {
  const { auth, backToPhone, resendOtp, setOtp, verifyOtp, dialCode } = useAuth();
  const [error, setError] = useState("");

  const handleVerify = async () => {
    const ok = await verifyOtp();
    if (!ok) {
      setError("Incorrect or expired code. Please try again.");
      return;
    }
    setError("");
  };

  const isEmail = auth.method === "email";

  return (
    <div className="animate-authStepIn">
      <h2 className="font-sans text-[26px] font-extrabold tracking-tight">
        {isEmail ? "Verify your email" : "Verify your number"}
      </h2>
      <p className="mb-[22px] mt-1.5 text-sm text-muted">
        Enter the 4-digit code sent to{" "}
        {isEmail ? auth.phone || "your email" : `${dialCode} ${auth.phone || "your number"}`}.
      </p>

      <OtpInput length={4} value={auth.otp} onChange={setOtp} error={error} autoFocus />

      <div className="mt-3 text-center text-[12.5px] text-muted">
        Didn&apos;t get it?{" "}
        <button onClick={resendOtp} className="font-bold text-accent-dark">
          Resend OTP
        </button>
      </div>

      <Button onClick={handleVerify} className="mt-[22px] w-full">
        Verify &amp; continue
      </Button>

      <button
        onClick={backToPhone}
        className="mt-3 w-full text-center text-[13px] font-bold text-accent-dark"
      >
        Change number
      </button>
    </div>
  );
}

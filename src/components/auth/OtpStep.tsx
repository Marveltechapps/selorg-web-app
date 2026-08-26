"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { OtpInput } from "@/components/ui/OtpInput";

export function OtpStep() {
  const { auth, backToPhone, resendOtp, setOtp, verifyOtp, dialCode } = useAuth();
  const [error, setError] = useState("");

  const handleVerify = () => {
    if (!verifyOtp()) {
      setError("Enter the code sent to your number");
      return;
    }
    setError("");
  };

  return (
    <div className="animate-authStepIn">
      <button
        onClick={backToPhone}
        className="mb-3 flex items-center gap-1.5 text-[13px] font-bold text-muted hover:text-accent-dark"
      >
        <ArrowLeft size={15} /> Back
      </button>
      <h2 className="font-sans text-[26px] font-extrabold tracking-tight">Verify your number</h2>
      <p className="mb-5 mt-1.5 text-sm text-muted">
        Enter the code sent to {dialCode} {auth.phone || "your number"}. Use{" "}
        <b className="text-ink">1234</b> for this demo.
      </p>

      <OtpInput length={4} value={auth.otp} onChange={setOtp} error={error} autoFocus />

      <Button onClick={handleVerify} className="mt-5 w-full">
        Verify &amp; continue
      </Button>

      <button
        onClick={resendOtp}
        className="mt-4 w-full text-center text-[13px] font-bold text-accent-dark"
      >
        Resend code
      </button>
    </div>
  );
}

"use client";

import { CheckCircle2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SignupStepper } from "./SignupStepper";

/** Name-only card shown after OTP for signup, first-time login, or any
 *  session that still has an empty profile name. */
export function SignupDetailsStep() {
  const { signup, setSignupField, signupError, completeSignup, dialCode, auth, backToPhone } = useAuth();
  const isLogin = auth.mode === "login";

  return (
    <div className="animate-authStepIn">
      {isLogin ? null : <SignupStepper step={3} />}
      <div className="my-[14px] inline-flex animate-badgePop items-center gap-[7px] rounded-[20px] bg-accent-tint px-3 py-1.5 text-xs font-extrabold text-accent-dark">
        <CheckCircle2 size={14} />
        {auth.method === "email"
          ? `${auth.phone || signup.email || "Email"} verified`
          : `${dialCode} ${auth.phone || signup.phone} verified`}
      </div>
      <h2 className="font-sans text-[20px] font-extrabold tracking-[-0.5px] min-[480px]:text-[22px]">
        Enter your name
      </h2>
      <p className="mb-4 mt-1 text-[13px] text-muted">
        {isLogin
          ? "Add your name to finish signing in."
          : "Tell us your name to finish setting up your account."}
      </p>

      <Input
        label="Your name"
        autoFocus
        value={signup.name}
        onChange={(e) => setSignupField("name", e.target.value)}
        placeholder="Enter your name"
        onKeyDown={(e) => {
          if (e.key === "Enter") void completeSignup();
        }}
      />

      {signupError ? (
        <div className="mt-3.5 rounded-[11px] border border-[#ffd9cf] bg-[#fff2ef] px-3.5 py-2.5 text-[12.5px] font-bold text-warn">
          {signupError}
        </div>
      ) : null}

      <Button onClick={() => void completeSignup()} disabled={auth.submitting} className="mt-5 w-full">
        {auth.submitting ? "Saving…" : isLogin ? "Sign in" : "Create my account"}
      </Button>

      <button
        type="button"
        onClick={backToPhone}
        disabled={auth.submitting}
        className="mt-3 w-full text-center text-[13px] font-bold text-accent-dark disabled:opacity-50"
      >
        {auth.method === "email" ? "Use a different email" : "Use a different number"}
      </button>
    </div>
  );
}

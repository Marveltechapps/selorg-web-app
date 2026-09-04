"use client";

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { AuthMethod } from "@/types";
import { DialCodePicker } from "./DialCodePicker";
import { SignupStepper } from "./SignupStepper";

export function PhoneStep() {
  const {
    auth,
    setAuthMode,
    setAuthMethod,
    setAuthPhone,
    signupError,
    dialCode,
    dialOpen,
    setDialOpen,
    setDialCode,
    startSignup,
    startLogin,
    loginAsGuest,
  } = useAuth();

  const isSignup = auth.mode === "signup";
  const isEmail = auth.method === "email";

  const loginMethods: { id: AuthMethod; label: string }[] = [
    { id: "mobile", label: "Mobile" },
    { id: "whatsapp", label: "WhatsApp" },
    { id: "email", label: "Email" },
  ];
  const signupChannels: { id: AuthMethod; label: string }[] = [
    { id: "mobile", label: "SMS" },
    { id: "whatsapp", label: "WhatsApp" },
  ];

  return (
    <div className="animate-authStepIn">
      <div className="mb-[22px] flex gap-1 rounded-[13px] border border-line bg-white p-1">
        <button
          onClick={() => setAuthMode("login")}
          className={cn(
            "flex-1 rounded-[10px] py-[11px] text-[13.5px] font-extrabold transition-all duration-200",
            !isSignup
              ? "bg-white text-accent-dark shadow-[0_2px_8px_-2px_rgba(40,60,20,.22)]"
              : "bg-transparent text-muted",
          )}
        >
          Log in
        </button>
        <button
          onClick={() => setAuthMode("signup")}
          className={cn(
            "flex-1 rounded-[10px] py-[11px] text-[13.5px] font-extrabold transition-all duration-200",
            isSignup
              ? "bg-white text-accent-dark shadow-[0_2px_8px_-2px_rgba(40,60,20,.22)]"
              : "bg-transparent text-muted",
          )}
        >
          Sign up
        </button>
      </div>

      {isSignup ? <SignupStepper step={1} /> : null}

      <h2 className="font-sans text-[26px] font-extrabold tracking-tight">
        {isSignup ? "Create your account" : "Welcome back"}
      </h2>
      <p className="mb-5 mt-1.5 text-sm text-muted">
        {isSignup
          ? "We'll verify your mobile number with a one-time code."
          : "Log in to continue to fresh & organic."}
      </p>

      {!isSignup ? (
        <div className="mb-5 flex gap-1.5 rounded-xl bg-accent-tint p-[5px]">
          {loginMethods.map((m) => (
            <button
              key={m.id}
              onClick={() => setAuthMethod(m.id)}
              className={cn(
                "flex-1 rounded-[9px] px-1 py-[9px] text-[13px] font-bold",
                auth.method === m.id ? "bg-white text-accent-dark shadow-sm" : "text-muted",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      ) : null}

      <label className="text-[12.5px] font-bold text-muted">
        {isEmail ? "Email address" : "Mobile number"} <span className="text-warn">*</span>
      </label>
      {isEmail ? (
        <div className="mt-2 flex h-[52px] items-center rounded-xl border-[1.5px] border-line px-3.5 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15">
          <input
            value={auth.phone}
            onChange={(e) => setAuthPhone(e.target.value)}
            placeholder="you@email.com"
            className="h-full min-w-0 flex-1 border-none bg-transparent text-base font-semibold outline-none"
          />
        </div>
      ) : (
        <div className="mt-2 flex h-[52px] items-center rounded-xl border-[1.5px] border-line focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15">
          <DialCodePicker
            dialCode={dialCode}
            dialOpen={dialOpen}
            setDialOpen={setDialOpen}
            setDialCode={setDialCode}
          />
          <span className="h-6.5 w-px bg-line" />
          <input
            value={auth.phone}
            onChange={(e) => setAuthPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
            inputMode="numeric"
            placeholder="Mobile number"
            className="h-full min-w-0 flex-1 border-none bg-transparent px-3.5 text-base font-semibold outline-none"
          />
        </div>
      )}

      {isSignup ? (
        <div className="mt-4">
          <div className="mb-2 text-[12.5px] font-bold text-muted">Send my code via</div>
          <div className="flex gap-1.5 rounded-xl bg-accent-tint p-[5px]">
            {signupChannels.map((m) => (
              <button
                key={m.id}
                onClick={() => setAuthMethod(m.id)}
                className={cn(
                  "flex-1 rounded-[9px] px-1 py-[9px] text-[13px] font-bold",
                  auth.method === m.id ? "bg-white text-accent-dark shadow-sm" : "text-muted",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {signupError ? (
        <div className="mt-3.5 rounded-[11px] border border-[#ffd9cf] bg-[#fff2ef] px-3.5 py-2.5 text-[12.5px] font-bold text-warn">
          {signupError}
        </div>
      ) : null}

      <Button
        onClick={isSignup ? startSignup : startLogin}
        disabled={auth.submitting}
        className={cn("w-full", isSignup ? "mt-5" : "mt-[22px]")}
      >
        {auth.submitting
          ? "Sending code…"
          : isSignup
            ? "Send verification code"
            : "Continue"}
      </Button>

      {!isSignup ? (
        <button
          onClick={loginAsGuest}
          className="mt-3 w-full text-center text-[13px] font-bold text-muted hover:text-accent-dark"
        >
          Skip for now
        </button>
      ) : null}

      {isSignup ? (
        <p className="mt-4 text-center text-[11.5px] leading-relaxed text-muted">
          By signing up you agree to Selorg&apos;s Terms of Service and Privacy Policy.
        </p>
      ) : null}
    </div>
  );
}

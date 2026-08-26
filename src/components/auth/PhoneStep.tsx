"use client";

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { DialCodePicker } from "./DialCodePicker";

export function PhoneStep() {
  const {
    auth,
    setAuthMode,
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

  return (
    <div className="animate-authStepIn">
      <div className="mb-5 flex gap-1 rounded-[13px] border border-line bg-white p-1">
        <button
          onClick={() => setAuthMode("login")}
          className={cn(
            "flex-1 rounded-[10px] py-2.5 text-[13.5px] font-extrabold",
            !isSignup ? "bg-accent text-white shadow" : "text-ink",
          )}
        >
          Log in
        </button>
        <button
          onClick={() => setAuthMode("signup")}
          className={cn(
            "flex-1 rounded-[10px] py-2.5 text-[13.5px] font-extrabold",
            isSignup ? "bg-accent text-white shadow" : "text-ink",
          )}
        >
          Sign up
        </button>
      </div>

      <h2 className="font-sans text-[26px] font-extrabold tracking-tight">
        {isSignup ? "Create your account" : "Welcome back"}
      </h2>
      <p className="mb-5 mt-1.5 text-sm text-muted">
        We&apos;ll verify your mobile number with a one-time code.
      </p>

      <label className="text-[12.5px] font-bold text-muted">
        Mobile number <span className="text-warn">*</span>
      </label>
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

      {signupError ? (
        <div className="mt-3.5 rounded-[11px] border border-[#ffd9cf] bg-[#fff2ef] px-3.5 py-2.5 text-[12.5px] font-bold text-warn">
          {signupError}
        </div>
      ) : null}

      <Button
        onClick={isSignup ? startSignup : startLogin}
        className="mt-5 w-full"
      >
        Send verification code
      </Button>

      {!isSignup ? (
        <button
          onClick={loginAsGuest}
          className="mt-4 w-full text-center text-[13px] font-bold text-muted hover:text-accent-dark"
        >
          Skip for now
        </button>
      ) : null}

      <p className="mt-4 text-center text-[11.5px] leading-relaxed text-muted">
        By continuing you agree to Selorg&apos;s Terms of Service and Privacy Policy.
      </p>
    </div>
  );
}

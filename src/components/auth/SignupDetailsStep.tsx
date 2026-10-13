"use client";

import { Fragment, useRef, type RefObject } from "react";
import { cn } from "@/lib/cn";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { AuthMethod, AuthMode } from "@/types";
import { DialCodePicker } from "./DialCodePicker";

const STEPS = [
  { n: 1, label: "Name" },
  { n: 2, label: "Email" },
] as const;

/** Signup is only two steps: name (with mobile) then email. Login stays on its own screen. */
export function SignupDetailsStep() {
  const {
    signup,
    setSignupField,
    signupError,
    sendSignupCode,
    continueToEmail,
    backToName,
    dialCode,
    dialOpen,
    setDialOpen,
    setDialCode,
    auth,
    setAuthMode,
    setAuthMethod,
    setAuthPhone,
  } = useAuth();
  const onEmail = auth.profileStep === "email";
  const phoneRef = useRef<HTMLInputElement>(null);

  return (
    <div className="animate-authStepIn">
      <ModeToggle mode={auth.mode} onChange={setAuthMode} />
      <ProfileSteps step={onEmail ? 2 : 1} />

      {onEmail ? (
        <EmailStep
          email={signup.email}
          error={signupError}
          submitting={auth.submitting}
          onChange={(value) => setSignupField("email", value)}
          onContinue={() => void sendSignupCode()}
          onSkip={() => void sendSignupCode({ skipEmail: true })}
          onBack={backToName}
        />
      ) : (
        <NameStep
          name={signup.name}
          phone={auth.phone.replace(/\D/g, "").slice(0, 10)}
          phoneRef={phoneRef}
          error={signupError}
          submitting={auth.submitting}
          dialCode={dialCode}
          dialOpen={dialOpen}
          setDialOpen={setDialOpen}
          setDialCode={setDialCode}
          method={auth.method === "email" ? "mobile" : auth.method}
          onName={(value) => setSignupField("name", value)}
          onPhone={(value) => setAuthPhone(value.replace(/\D/g, "").slice(0, 10))}
          onMethod={setAuthMethod}
          onContinue={() => {
            const phone = (phoneRef.current?.value ?? auth.phone).replace(/\D/g, "").slice(0, 10);
            if (phone !== auth.phone) setAuthPhone(phone);
            continueToEmail(phone);
          }}
        />
      )}
    </div>
  );
}

function ModeToggle({ mode, onChange }: { mode: AuthMode; onChange: (mode: AuthMode) => void }) {
  return (
    <div className="mb-4 flex gap-1 rounded-[12px] bg-accent-tint p-1">
      <button
        type="button"
        onClick={() => onChange("login")}
        className={cn(
          "flex-1 rounded-[9px] py-2 text-[13px] font-extrabold transition-all duration-200 min-[480px]:py-2.5",
          mode === "login"
            ? "bg-white text-accent-dark shadow-[0_2px_8px_-2px_rgba(40,60,20,.22)]"
            : "bg-transparent text-muted",
        )}
      >
        Log in
      </button>
      <button
        type="button"
        onClick={() => onChange("signup")}
        className={cn(
          "flex-1 rounded-[9px] py-2 text-[13px] font-extrabold transition-all duration-200 min-[480px]:py-2.5",
          mode === "signup"
            ? "bg-white text-accent-dark shadow-[0_2px_8px_-2px_rgba(40,60,20,.22)]"
            : "bg-transparent text-muted",
        )}
      >
        Sign up
      </button>
    </div>
  );
}

function ProfileSteps({ step }: { step: 1 | 2 }) {
  return (
    <div className="mb-[18px] flex items-center gap-1.5">
      {STEPS.map((item, i) => {
        const done = step > item.n;
        const on = step === item.n;
        return (
          <Fragment key={item.n}>
            <span
              className={cn(
                "flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] text-[11px] font-extrabold",
                done || on ? "border-accent bg-accent text-on-accent" : "border-line bg-white text-[#9a9c93]",
              )}
            >
              {done ? "✓" : item.n}
            </span>
            <span className={cn("text-[11.5px]", on ? "font-extrabold text-accent-dark" : "font-semibold text-[#9a9c93]")}>
              {item.label}
            </span>
            {i < STEPS.length - 1 ? (
              <span className={cn("h-0.5 min-w-2.5 flex-1 rounded-sm", done ? "bg-accent" : "bg-line")} />
            ) : null}
          </Fragment>
        );
      })}
    </div>
  );
}

function NameStep({
  name,
  phone,
  phoneRef,
  error,
  submitting,
  dialCode,
  dialOpen,
  setDialOpen,
  setDialCode,
  method,
  onName,
  onPhone,
  onMethod,
  onContinue,
}: {
  name: string;
  phone: string;
  phoneRef: RefObject<HTMLInputElement | null>;
  error: string;
  submitting: boolean;
  dialCode: string;
  dialOpen: boolean;
  setDialOpen: (open: boolean) => void;
  setDialCode: (code: string) => void;
  method: AuthMethod;
  onName: (value: string) => void;
  onPhone: (value: string) => void;
  onMethod: (method: AuthMethod) => void;
  onContinue: () => void;
}) {
  return (
    <>
      <h2 className="font-sans text-[20px] font-extrabold tracking-[-0.5px] min-[480px]:text-[22px]">
        Enter your name
      </h2>
      <p className="mb-4 mt-1 text-[13px] text-muted">Step 1 of 2. We’ll ask for an email next.</p>
      <Input
        label="Your name"
        autoFocus
        autoComplete="name"
        maxLength={60}
        value={name}
        aria-invalid={Boolean(error)}
        onChange={(e) => onName(e.target.value)}
        placeholder="Enter your name"
        onKeyDown={(e) => {
          if (e.key === "Enter") onContinue();
        }}
      />
      <label className="mt-4 block text-[12.5px] font-bold text-muted">
        Mobile number <span className="text-warn">*</span>
      </label>
      <div className="mt-2 flex h-12 min-w-0 items-center rounded-xl border-[1.5px] border-line focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15 min-[560px]:h-[52px]">
        <DialCodePicker
          dialCode={dialCode}
          dialOpen={dialOpen}
          setDialOpen={setDialOpen}
          setDialCode={setDialCode}
        />
        <span className="h-6.5 w-px shrink-0 bg-line" />
        <input
          ref={phoneRef}
          value={phone}
          onChange={(e) => onPhone(e.target.value)}
          inputMode="numeric"
          autoComplete="tel"
          maxLength={10}
          placeholder="10-digit mobile number"
          className="h-full min-w-0 flex-1 border-none bg-transparent px-2.5 text-[15px] font-semibold outline-none placeholder:text-[13px] placeholder:font-medium min-[560px]:px-3 min-[560px]:text-base"
        />
      </div>
      <div className="mt-4">
        <div className="mb-2 text-[12.5px] font-bold text-muted">Send my code via</div>
        <div className="flex gap-1.5 rounded-xl bg-accent-tint p-[5px]">
          {([
            { id: "mobile" as const, label: "SMS" },
            { id: "whatsapp" as const, label: "WhatsApp" },
          ]).map((channel) => (
            <button
              type="button"
              key={channel.id}
              onClick={() => onMethod(channel.id)}
              className={cn(
                "flex-1 rounded-[9px] px-1 py-[9px] text-[13px] font-bold",
                method === channel.id ? "bg-white text-accent-dark shadow-sm" : "text-muted",
              )}
            >
              {channel.label}
            </button>
          ))}
        </div>
      </div>
      {error ? (
        <div
          role="alert"
          className="mt-3.5 rounded-[11px] border border-[#ffd9cf] bg-[#fff2ef] px-3.5 py-2.5 text-[12.5px] font-bold text-warn"
        >
          {error}
        </div>
      ) : null}
      <Button onClick={onContinue} disabled={submitting} className="mt-5 w-full">
        Continue
      </Button>
    </>
  );
}

function EmailStep({
  email,
  error,
  submitting,
  onChange,
  onContinue,
  onSkip,
  onBack,
}: {
  email: string;
  error: string;
  submitting: boolean;
  onChange: (value: string) => void;
  onContinue: () => void;
  onSkip: () => void;
  onBack: () => void;
}) {
  return (
    <>
      <h2 className="font-sans text-[20px] font-extrabold tracking-[-0.5px] min-[480px]:text-[22px]">
        Enter your email
      </h2>
      <p className="mb-4 mt-1 text-[13px] text-muted">
        Step 2 of 2. Optional — add an email for receipts, or skip it.
      </p>
      <Input
        label="Email"
        type="email"
        autoFocus
        autoComplete="email"
        inputMode="email"
        value={email}
        error={error || undefined}
        aria-invalid={Boolean(error)}
        onChange={(e) => onChange(e.target.value)}
        placeholder="name@email.com"
        onKeyDown={(e) => {
          if (e.key === "Enter") onContinue();
        }}
      />
      <Button onClick={onContinue} disabled={submitting} className="mt-5 w-full">
        {submitting ? "Sending code…" : "Continue"}
      </Button>
      <Button variant="outline" onClick={onSkip} disabled={submitting} className="mt-2.5 w-full">
        Skip for now
      </Button>
      <button
        type="button"
        onClick={onBack}
        disabled={submitting}
        className="mt-3 w-full text-center text-[13px] font-bold text-accent-dark disabled:opacity-50"
      >
        Back to name
      </button>
    </>
  );
}

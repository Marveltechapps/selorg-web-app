"use client";

import { Fragment } from "react";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const STEPS = [
  { n: 1, label: "Name" },
  { n: 2, label: "Email" },
] as const;

/** Name, then an optional email, after a first-time phone or WhatsApp OTP. */
export function SignupDetailsStep() {
  const {
    signup,
    setSignupField,
    signupError,
    completeSignup,
    continueToEmail,
    backToName,
    dialCode,
    auth,
    backToPhone,
  } = useAuth();
  const askEmail = auth.method !== "email";
  const onEmail = askEmail && auth.profileStep === "email";

  return (
    <div className="animate-authStepIn">
      {askEmail ? <ProfileSteps step={onEmail ? 2 : 1} /> : null}
      <div className="my-[14px] inline-flex animate-badgePop items-center gap-[7px] rounded-[20px] bg-accent-tint px-3 py-1.5 text-xs font-extrabold text-accent-dark">
        <CheckCircle2 size={14} />
        {auth.method === "email"
          ? `${auth.phone || signup.email || "Email"} verified`
          : `${dialCode} ${auth.phone || signup.phone} verified`}
      </div>

      {onEmail ? (
        <EmailStep
          email={signup.email}
          error={signupError}
          submitting={auth.submitting}
          onChange={(value) => setSignupField("email", value)}
          onContinue={() => void completeSignup()}
          onSkip={() => void completeSignup({ skipEmail: true })}
          onBack={backToName}
        />
      ) : (
        <NameStep
          name={signup.name}
          error={signupError}
          submitting={auth.submitting}
          askEmail={askEmail}
          isLogin={auth.mode === "login"}
          onChange={(value) => setSignupField("name", value)}
          onContinue={() => {
            if (askEmail) continueToEmail();
            else void completeSignup();
          }}
          onUseDifferent={backToPhone}
          differentLabel={auth.method === "email" ? "Use a different email" : "Use a different number"}
        />
      )}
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
                done || on ? "border-accent bg-accent text-white" : "border-line bg-white text-[#9a9c93]",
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
  error,
  submitting,
  askEmail,
  isLogin,
  onChange,
  onContinue,
  onUseDifferent,
  differentLabel,
}: {
  name: string;
  error: string;
  submitting: boolean;
  askEmail: boolean;
  isLogin: boolean;
  onChange: (value: string) => void;
  onContinue: () => void;
  onUseDifferent: () => void;
  differentLabel: string;
}) {
  return (
    <>
      <h2 className="font-sans text-[20px] font-extrabold tracking-[-0.5px] min-[480px]:text-[22px]">
        Enter your name
      </h2>
      <p className="mb-4 mt-1 text-[13px] text-muted">
        {askEmail ? "Step 1 of 2. We’ll ask for an email next — that part is optional." : "Add your name to finish signing in."}
      </p>
      <Input
        label="Your name"
        autoFocus
        autoComplete="name"
        maxLength={60}
        value={name}
        error={error || undefined}
        aria-invalid={Boolean(error)}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Enter your name"
        onKeyDown={(e) => {
          if (e.key === "Enter") onContinue();
        }}
      />
      <Button onClick={onContinue} disabled={submitting} className="mt-5 w-full">
        {submitting ? "Saving…" : askEmail ? "Continue" : isLogin ? "Sign in" : "Create my account"}
      </Button>
      <button
        type="button"
        onClick={onUseDifferent}
        disabled={submitting}
        className="mt-3 w-full text-center text-[13px] font-bold text-accent-dark disabled:opacity-50"
      >
        {differentLabel}
      </button>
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
        {submitting ? "Saving…" : "Continue"}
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

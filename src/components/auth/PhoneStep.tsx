"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { contentService } from "@/services/contentService";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { AuthMethod } from "@/types";
import { DialCodePicker } from "./DialCodePicker";
import { brand } from "@/brands";

export function PhoneStep() {
  const [legal, setLegal] = useState<{
    preamble: string;
    connector: string;
    termsLabel: string;
    termsHref: string;
    privacyLabel: string;
    privacyHref: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void contentService.getLegalConfig().then((config) => {
      if (cancelled || !config) return;
      const terms = config.terms;
      const privacy = config.privacy;
      setLegal({
        preamble: config.preamble || "By continuing, you agree to our ",
        connector: config.connector || " and ",
        termsLabel: terms?.label || "Terms of Service",
        termsHref: terms?.type === "url" && terms.url ? terms.url : "/legal/terms",
        privacyLabel: privacy?.label || "Privacy Policy",
        privacyHref: privacy?.type === "url" && privacy.url ? privacy.url : "/legal/privacy",
      });
    }).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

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
    startLogin,
  } = useAuth();
  const identifierRef = useRef<HTMLInputElement>(null);

  const isEmail = auth.method === "email";
  const phoneDigits = auth.phone.replace(/\D/g, "").slice(0, 10);

  const loginMethods: { id: AuthMethod; label: string }[] = [
    { id: "mobile", label: "Mobile" },
    { id: "whatsapp", label: "WhatsApp" },
    { id: "email", label: "Email" },
  ];
  /** Read the live input value so Continue works even if a synthetic fill
   *  updated the DOM ahead of React state (Playwright / autofill). */
  const readIdentifier = () => {
    const raw = (identifierRef.current?.value ?? auth.phone).trim();
    if (isEmail) return raw;
    return raw.replace(/\D/g, "").slice(0, 10);
  };

  const handleContinue = () => {
    const identifier = readIdentifier();
    if (identifier !== auth.phone) setAuthPhone(identifier);
    void startLogin(identifier);
  };

  return (
    <div className="animate-authStepIn">
      <div className="mb-4 flex gap-1 rounded-[12px] bg-accent-tint p-1 min-[720px]:mb-4">
        <button
          type="button"
          onClick={() => setAuthMode("login")}
          className={cn(
            "flex-1 rounded-[9px] py-2 text-[13px] font-extrabold transition-all duration-200 min-[480px]:py-2.5",
            auth.mode === "login"
              ? "bg-white text-accent-dark shadow-[0_2px_8px_-2px_rgba(40,60,20,.22)]"
              : "bg-transparent text-muted",
          )}
        >
          Log in
        </button>
        <button
          type="button"
          onClick={() => setAuthMode("signup")}
          className={cn(
            "flex-1 rounded-[9px] py-2 text-[13px] font-extrabold transition-all duration-200 min-[480px]:py-2.5",
            auth.mode === "signup"
              ? "bg-white text-accent-dark shadow-[0_2px_8px_-2px_rgba(40,60,20,.22)]"
              : "bg-transparent text-muted",
          )}
        >
          Sign up
        </button>
      </div>

      <h2 className="font-sans text-[20px] font-extrabold tracking-tight min-[480px]:text-[22px]">
        Welcome back
      </h2>
      <p className="mb-3.5 mt-1 text-[13px] text-muted min-[480px]:mb-4">
        {brand.copy.loginSubtitle}
      </p>

      <div className="mb-4 flex gap-1 rounded-xl bg-accent-tint p-1 min-[560px]:mb-5 min-[560px]:gap-1.5 min-[560px]:p-[5px]">
          {loginMethods.map((m) => (
            <button
              type="button"
              key={m.id}
              onClick={() => setAuthMethod(m.id)}
              className={cn(
                "flex-1 rounded-[9px] px-0.5 py-2 text-[12.5px] font-bold min-[560px]:px-1 min-[560px]:py-[9px] min-[560px]:text-[13px]",
                auth.method === m.id ? "bg-white text-accent-dark shadow-sm" : "text-muted",
              )}
            >
              {m.label}
            </button>
          ))}
      </div>

      <label className="text-[12.5px] font-bold text-muted">
        {isEmail ? "Email address" : "Mobile number"} <span className="text-warn">*</span>
      </label>
      {isEmail ? (
        <div
          key="email-field"
          className="mt-2 flex h-12 items-center rounded-xl border-[1.5px] border-line px-3.5 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15 min-[560px]:h-[52px]"
        >
          <input
            ref={identifierRef}
            value={auth.phone}
            onChange={(e) => setAuthPhone(e.target.value)}
            type="email"
            autoComplete="email"
            inputMode="email"
            maxLength={254}
            placeholder="name@example.com"
            className="h-full min-w-0 flex-1 border-none bg-transparent text-[15px] font-semibold outline-none placeholder:text-[13px] placeholder:font-medium min-[560px]:text-base min-[560px]:placeholder:text-[13.5px]"
          />
        </div>
      ) : (
        <div
          key="phone-field"
          className="mt-2 flex h-12 min-w-0 items-center rounded-xl border-[1.5px] border-line focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15 min-[560px]:h-[52px]"
        >
          <DialCodePicker
            dialCode={dialCode}
            dialOpen={dialOpen}
            setDialOpen={setDialOpen}
            setDialCode={setDialCode}
          />
          <span className="h-6.5 w-px shrink-0 bg-line" />
          <input
            ref={identifierRef}
            value={phoneDigits}
            onChange={(e) => setAuthPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
            inputMode="numeric"
            autoComplete="tel"
            maxLength={10}
            placeholder="10-digit mobile number"
            className="h-full min-w-0 flex-1 border-none bg-transparent px-2.5 text-[15px] font-semibold outline-none placeholder:text-[13px] placeholder:font-medium min-[560px]:px-3 min-[560px]:text-base min-[560px]:placeholder:text-[13.5px]"
          />
        </div>
      )}

      {signupError ? (
        <div
          role="alert"
          className="mt-3.5 rounded-[11px] border border-[#ffd9cf] bg-[#fff2ef] px-3.5 py-2.5 text-[12.5px] font-bold text-warn"
        >
          {signupError}
        </div>
      ) : null}

      <Button
        type="button"
        onClick={handleContinue}
        disabled={auth.submitting}
        className="mt-[22px] w-full"
      >
        {auth.submitting ? "Sending code…" : "Continue"}
      </Button>
      {legal ? (
        <p className="mt-4 text-center text-[12px] leading-relaxed text-muted">
          {legal.preamble}
          <Link href={legal.termsHref} className="font-bold text-accent-dark">
            {legal.termsLabel}
          </Link>
          {legal.connector}
          <Link href={legal.privacyHref} className="font-bold text-accent-dark">
            {legal.privacyLabel}
          </Link>
        </p>
      ) : null}
    </div>
  );
}

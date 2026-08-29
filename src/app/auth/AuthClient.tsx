"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { PhoneStep } from "@/components/auth/PhoneStep";
import { OtpStep } from "@/components/auth/OtpStep";
import { SignupDetailsStep } from "@/components/auth/SignupDetailsStep";

export function AuthClient() {
  const { auth } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (auth.loggedIn) {
      const redirect = searchParams.get("redirect");
      router.replace(redirect && redirect.startsWith("/") ? redirect : "/");
    }
  }, [auth.loggedIn, router, searchParams]);

  return (
    <div
      className="flex min-h-screen items-center justify-center p-[26px]"
      style={{
        background: "radial-gradient(1100px 560px at 18% -10%, #eef4e6, #ffffff)",
      }}
    >
      <div
        className="grid w-full max-w-[940px] animate-authCardIn grid-cols-1 overflow-hidden rounded-[26px] border border-line bg-white md:grid-cols-2"
        style={{ boxShadow: "0 34px 80px -34px rgba(40,60,20,.42)" }}
      >
        <AuthBrandPanel />
        <div className="flex flex-col justify-center p-6 sm:p-[44px_40px]">
          {auth.step === "phone" ? <PhoneStep /> : null}
          {auth.step === "otp" ? <OtpStep /> : null}
          {auth.step === "details" ? <SignupDetailsStep /> : null}
        </div>
      </div>
    </div>
  );
}

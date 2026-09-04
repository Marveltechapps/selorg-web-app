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
      className="flex min-h-screen items-center justify-center p-4 min-[900px]:p-[26px]"
      style={{
        background: "radial-gradient(1100px 560px at 18% -10%, #eef4e6, #ffffff)",
      }}
    >
      {/* The design source only drops the brand panel below 560px, which leaves
          561-899px rendering two ~293px columns: the 36px hero headline wraps to
          three lines into the stats row, and the dial-code + number field is wider
          than the column it sits in. The split now waits for 900px, where each
          column is ~430px, and narrower viewports get the single-column form card. */}
      <div
        className="grid w-full max-w-[420px] animate-authCardIn grid-cols-1 overflow-hidden rounded-[20px] border border-line bg-white min-[900px]:max-w-[940px] min-[900px]:grid-cols-2 min-[900px]:rounded-[26px]"
        style={{ boxShadow: "0 34px 80px -34px rgba(40,60,20,.42)" }}
      >
        <AuthBrandPanel />
        <div className="flex flex-col justify-center p-6 min-[900px]:p-[44px_40px]">
          {auth.step === "phone" ? <PhoneStep /> : null}
          {auth.step === "otp" ? <OtpStep /> : null}
          {auth.step === "details" ? <SignupDetailsStep /> : null}
        </div>
      </div>
    </div>
  );
}

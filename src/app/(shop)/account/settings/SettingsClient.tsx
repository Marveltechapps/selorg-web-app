"use client";

import { useState } from "react";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { confirmDeleteAccount, sendDeleteAccountOtp } from "@/services/authService";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { OtpInput } from "@/components/ui/OtpInput";
import { ApiError } from "@/services/api";
import { brand } from "@/brands";

type Step = "confirm" | "otp";

export function SettingsClient() {
  const { logout, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("confirm");
  const [sessionId, setSessionId] = useState("");
  const [maskedContact, setMaskedContact] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const close = () => {
    if (busy) return;
    setOpen(false);
    setStep("confirm");
    setOtp("");
    setError("");
    setSessionId("");
    setMaskedContact("");
  };

  const openConfirm = () => {
    setError("");
    setStep("confirm");
    setOtp("");
    setOpen(true);
  };

  const start = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await sendDeleteAccountOtp();
      setSessionId(result.sessionId);
      setMaskedContact(result.maskedContact || profile.phone || profile.email || "your registered contact");
      setOtp("");
      setStep("otp");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not start account deletion.",
      );
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (otp.trim().length < 4) {
      setError("Enter the 4-digit code.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await confirmDeleteAccount(sessionId, otp.trim());
      logout();
      window.location.replace("/");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not delete your account.",
      );
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <h2 className="text-lg font-extrabold">Settings</h2>
      <p className="mt-1 text-sm text-muted">{`Manage your ${brand.name} account.`}</p>

      <div className="mt-5 rounded-xl border border-line p-4">
        <h3 className="text-[15px] font-extrabold text-warn">Delete account</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Permanently closes your account. Your name, mobile number, email, saved addresses, and cart are removed.
          You can sign up again later with the same number. Orders already placed stay on record for delivery and refunds.
        </p>
        <Button variant="danger" className="mt-4" onClick={openConfirm}>
          Delete account
        </Button>
      </div>

      <Modal
        open={open}
        onClose={close}
        title={step === "confirm" ? "Delete account?" : "Confirm with code"}
        className="max-w-[430px]"
      >
        {step === "confirm" ? (
          <div>
            <div className="mb-4 flex justify-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-line bg-[#fff5f3] text-warn">
                <AlertTriangle size={26} />
              </span>
            </div>
            <p className="text-center text-[15px] font-extrabold text-ink">
              {`Delete your ${brand.name} account?`}
            </p>
            <p className="mt-2 text-center text-sm leading-relaxed text-muted">
              This cannot be undone. Your name, mobile number, email, saved addresses, and cart will be removed.
              We will send a code to confirm it is you
              {profile.phone ? ` (${profile.phone})` : ""}.
            </p>
            {error ? <p className="mt-3 text-center text-sm font-bold text-warn">{error}</p> : null}
            <div className="mt-5 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={close} disabled={busy}>
                Cancel
              </Button>
              <Button variant="danger" className="flex-1" onClick={() => void start()} disabled={busy}>
                {busy ? "Sending code…" : "Send code"}
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-4 flex justify-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-line bg-accent-tint text-accent-dark">
                <ShieldAlert size={26} />
              </span>
            </div>
            <p className="text-center text-[15px] font-extrabold text-ink">Enter the verification code</p>
            <p className="mt-2 mb-4 text-center text-sm text-muted">
              We sent a 4-digit code to {maskedContact}.
            </p>
            <OtpInput length={4} value={otp} onChange={setOtp} error={error} autoFocus />
            <div className="mt-5 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={close} disabled={busy}>
                Cancel
              </Button>
              <Button variant="danger" className="flex-1" onClick={() => void confirm()} disabled={busy}>
                {busy ? "Deleting…" : "Delete account"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Pencil } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getProfile } from "@/services/authService";
import { phoneInputDigits } from "@/lib/validation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function ProfileClient() {
  const {
    profile,
    profileEditing,
    profileDraft,
    profileError,
    profileSaving,
    phoneLocked,
    startEditProfile,
    cancelEditProfile,
    setProfileField,
    saveProfile,
  } = useAuth();
  const [customerId, setCustomerId] = useState("");

  useEffect(() => {
    let cancelled = false;
    getProfile()
      .then((fresh) => {
        if (!cancelled) setCustomerId(fresh.uniqueId || "");
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  if (!profileEditing) {
    return (
      <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Personal information</h2>
          <Button variant="secondary" size="sm" onClick={startEditProfile}>
            <Pencil size={13} /> Edit
          </Button>
        </div>
        <div className="flex flex-col divide-y divide-line">
          <Field label="Customer ID" value={customerId || "—"} />
          <Field label="Full name" value={profile.name || "—"} />
          <Field label="Email address" value={profile.email || "Not added"} />
          <Field
            label="Mobile number"
            value={
              <span className="flex items-center gap-2">
                {profile.phone}
                <span className="rounded-[20px] bg-accent-tint px-2 py-0.5 text-[10.5px] font-extrabold tracking-wide text-accent-dark">
                  VERIFIED
                </span>
              </span>
            }
          />
        </div>
      </div>
    );
  }

  const nameError = /name/i.test(profileError) ? profileError : undefined;
  const emailError = /email/i.test(profileError) ? profileError : undefined;
  const phoneError = /mobile|phone/i.test(profileError) ? profileError : undefined;

  return (
    <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <h2 className="mb-4 text-lg font-extrabold">Personal information</h2>
      <div className="mb-3.5 flex items-center justify-between border-b border-line pb-3 text-sm">
        <span className="text-muted">Customer ID</span>
        <span className="font-extrabold tracking-wide text-accent-dark">{customerId || "—"}</span>
      </div>
      <div className="flex flex-col gap-3.5">
        <Input
          label="Full name"
          autoComplete="name"
          maxLength={60}
          value={profileDraft.name}
          error={nameError}
          aria-invalid={Boolean(nameError)}
          onChange={(e) => setProfileField("name", e.target.value)}
        />
        <div>
          <Input
            label="Email address (optional)"
            type="email"
            autoComplete="email"
            inputMode="email"
            maxLength={254}
            value={profileDraft.email}
            error={emailError}
            aria-invalid={Boolean(emailError)}
            onChange={(e) => setProfileField("email", e.target.value)}
            placeholder="name@example.com"
          />
          <p className="mt-1.5 text-[11.5px] text-muted">
            Used for order receipts. You can save your name without adding an email.
          </p>
        </div>
        <div>
          <Input
            label="Mobile number"
            inputMode="numeric"
            autoComplete="tel"
            maxLength={phoneLocked ? undefined : 10}
            placeholder={phoneLocked ? undefined : "10-digit mobile number"}
            value={profileDraft.phone}
            readOnly={phoneLocked}
            disabled={phoneLocked}
            error={phoneError}
            aria-invalid={Boolean(phoneError)}
            onChange={(e) => setProfileField("phone", phoneInputDigits(e.target.value))}
          />
          <div className="mt-1.5 text-[11.5px] text-muted">
            {phoneLocked
              ? "Your verified mobile number can't be changed here. Contact support to update it."
              : "Changing this needs a one-time verification on the new number."}
          </div>
        </div>
        {profileError && !nameError && !emailError && !phoneError ? (
          <p role="alert" className="text-xs font-semibold text-warn">
            {profileError}
          </p>
        ) : null}
        <div className="mt-2 flex gap-3">
          <Button variant="outline" onClick={cancelEditProfile} className="flex-1" disabled={profileSaving}>
            Cancel
          </Button>
          <Button onClick={() => void saveProfile()} className="flex-1" disabled={profileSaving}>
            {profileSaving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-3 text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

"use client";

import { Loader2, ShieldCheck, XCircle } from "lucide-react";
import { useWallet } from "@/context/WalletContext";
import { useUI } from "@/context/UIContext";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { OtpInput } from "@/components/ui/OtpInput";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import type { TopupMethod } from "@/types";

const METHODS: { id: TopupMethod; label: string }[] = [
  { id: "upi", label: "UPI" },
  { id: "card", label: "Card" },
  { id: "netbanking", label: "Netbanking" },
];

export function WalletTopupModal() {
  const { modal } = useUI();
  const {
    walletTopup,
    topupStep,
    topupMethod,
    setTopupMethod,
    topupVpa,
    setTopupVpa,
    topupCard,
    setTopupCard,
    topupOtp,
    setTopupOtp,
    topupError,
    topupRef,
    submitTopup,
    confirmTopupOtp,
    retryTopup,
    closeTopup,
  } = useWallet();
  const open = modal?.type === "walletTopup";
  const amount = parseInt(walletTopup, 10) || 0;

  return (
    <Modal open={open} onClose={closeTopup} className="max-w-[430px] overflow-hidden p-0">
      <div className="flex items-center justify-between gap-3 bg-[#20241c] px-5 py-[15px] text-white">
        <div>
          <div className="text-sm font-extrabold">Add money to wallet</div>
          <div className="text-[11px] opacity-70">Secure payment · encrypted</div>
        </div>
        <div className="text-right">
          <div className="text-[11px] opacity-70">Amount</div>
          <div className="text-[17px] font-extrabold">{formatMoney(amount)}</div>
        </div>
      </div>

      {topupStep === "method" ? (
        <div className="flex flex-col gap-3.5 p-5">
          <div className="flex gap-2">
            {METHODS.map((m) => (
              <button
                key={m.id}
                onClick={() => setTopupMethod(m.id)}
                className={cn(
                  "flex-1 rounded-[11px] border-[1.5px] py-[11px] text-[13px] font-bold",
                  topupMethod === m.id
                    ? "border-accent bg-accent-tint text-accent-dark"
                    : "border-line",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
          {topupMethod === "upi" ? (
            <Input
              label="UPI ID"
              placeholder="name@okbank"
              value={topupVpa}
              onChange={(e) => setTopupVpa(e.target.value)}
            />
          ) : topupMethod === "card" ? (
            <Input
              label="Card number"
              placeholder="1234 5678 9012 3456"
              value={topupCard}
              onChange={(e) => setTopupCard(e.target.value)}
              inputMode="numeric"
            />
          ) : (
            <p className="rounded-[11px] border border-line bg-[#f6f6f0] px-3.5 py-[13px] text-[13px] leading-relaxed text-muted">
              You&apos;ll be redirected to your bank&apos;s secure netbanking page to authorise this transfer.
            </p>
          )}
          {topupError ? <span className="text-xs font-semibold text-warn">{topupError}</span> : null}
          <Button onClick={() => void submitTopup()} className="w-full">
            Continue
          </Button>
        </div>
      ) : null}

      {topupStep === "processing" ? (
        <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <Loader2 size={32} className="animate-spin-slow text-accent" />
          <span className="text-sm font-bold text-muted">Processing your request…</span>
        </div>
      ) : null}

      {topupStep === "otp" ? (
        <div className="flex flex-col gap-4 px-5 py-[22px]">
          <p className="text-sm text-muted">
            Enter the 6-digit code sent to confirm. Use <b>123456</b> for this demo.
          </p>
          <OtpInput length={6} value={topupOtp} onChange={setTopupOtp} autoFocus />
          {topupError ? <span className="text-xs font-semibold text-warn">{topupError}</span> : null}
          <Button onClick={() => void confirmTopupOtp()} className="w-full">
            Confirm
          </Button>
        </div>
      ) : null}

      {topupStep === "success" ? (
        <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
          <ShieldCheck size={40} className="text-accent" />
          <span className="text-lg font-extrabold">₹{amount} added successfully</span>
          <span className="text-xs text-muted">Ref: {topupRef}</span>
          <Button onClick={closeTopup} className="mt-2 w-full">
            Done
          </Button>
        </div>
      ) : null}

      {topupStep === "failed" ? (
        <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
          <XCircle size={40} className="text-warn" />
          <span className="text-sm font-bold text-warn">{topupError}</span>
          <Button onClick={retryTopup} className="mt-2 w-full">
            Try again
          </Button>
        </div>
      ) : null}
    </Modal>
  );
}

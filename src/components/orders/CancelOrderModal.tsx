"use client";

import { useEffect, useRef, useState } from "react";
import { useOrders } from "@/context/OrdersContext";
import { useUI } from "@/context/UIContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/cn";
import { cancellationNotice, isCancelAllowed, type CancelCheckStatus, type CancelEligibility } from "@/lib/cancellation";
import { formatOrderRef } from "@/lib/orders";
import { orderService } from "@/services/orderService";
import type { Order } from "@/types";

/** Same catalogue as the customer mobile CancelOrderSheet. */
const CANCEL_REASONS = [
  "Ordered by mistake",
  "Delivery taking too long",
  "Want to change items",
  "Found a better price",
  "Other",
] as const;

type RefundMethod = "wallet" | "bank_transfer";

/**
 * Full Selorg Wallet orders refund to the wallet only. UPI / card / net banking
 * (including wallet + gateway splits) can go to the wallet or back via Worldline.
 */
export function refundOptionsFor(order: Order): RefundMethod[] {
  if (order.paymentStatus && order.paymentStatus !== "paid") return [];
  const label = order.payment.trim().toLowerCase();
  const type = (order.paymentType ?? "").toLowerCase();
  if (type === "cash" || type === "cod" || label.includes("cash") || /\bcod\b/.test(label)) return [];

  const walletType = type === "wallet" || type === "selorg_wallet";
  const walletOnly =
    label === "selorg wallet" || (walletType && (order.onlineAmount ?? 0) <= 0 && !/upi|card|net\s*bank|worldline/.test(label));
  if (walletOnly) return ["wallet"];

  if (walletType || /upi|card|net\s*bank|wallet|worldline|digital/.test(label)) return ["wallet", "bank_transfer"];
  return [];
}

const REFUND_OPTIONS: Record<RefundMethod, { title: string; sub: string }> = {
  wallet: { title: "Selorg Wallet", sub: "Credit the amount back to your Selorg Wallet" },
  bank_transfer: { title: "Account refund", sub: "Worldline refunds the bank, UPI, or card you paid with" },
};

const IFSC = /^[A-Za-z]{4}0[A-Za-z0-9]{6}$/;

export function CancelOrderModal() {
  const { modal, closeModal } = useUI();
  const { cancelOrder, getOrder } = useOrders();
  const open = modal?.type === "cancelOrder";
  const orderId = open ? modal.orderId : "";
  const order = orderId ? getOrder(orderId) : undefined;
  const refundOptions = order ? refundOptionsFor(order) : [];
  const chooseRefund = refundOptions.length > 0;
  const walletOnly = refundOptions.length === 1 && refundOptions[0] === "wallet";

  const [reason, setReason] = useState<string | null>(null);
  const [step, setStep] = useState<"reason" | "refund">("reason");
  const [refundMethod, setRefundMethod] = useState<RefundMethod | null>(null);
  const [holder, setHolder] = useState("");
  const [account, setAccount] = useState("");
  const [confirmAccount, setConfirmAccount] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [bankName, setBankName] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [cancelStatus, setCancelStatus] = useState<CancelCheckStatus>("idle");
  const [eligibility, setEligibility] = useState<CancelEligibility | null>(null);

  useEffect(() => {
    if (!open) {
      setReason(null);
      setStep("reason");
      setRefundMethod(null);
      setHolder("");
      setAccount("");
      setConfirmAccount("");
      setIfsc("");
      setBankName("");
      setFormError("");
      setSubmitting(false);
      submittingRef.current = false;
      setCancelStatus("idle");
      setEligibility(null);
      return;
    }
    if (!orderId) return;
    let cancelled = false;
    setCancelStatus("loading");
    setEligibility(null);
    void orderService
      .getCancelEligibility(orderId)
      .then((next) => {
        if (cancelled) return;
        setEligibility(next);
        setCancelStatus("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setEligibility(null);
        setCancelStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [open, orderId]);

  if (!open) return null;

  const handleClose = () => {
    if (submitting) return;
    closeModal();
  };

  const bankError = (() => {
    if (holder.trim().length < 2) return "Enter the account holder name";
    if (!/^\d{9,18}$/.test(account.trim())) return "Enter a valid account number (9–18 digits)";
    if (account.trim() !== confirmAccount.trim()) return "Account numbers do not match";
    if (!IFSC.test(ifsc.trim())) return "Enter a valid 11-character IFSC";
    if (bankName.trim().length < 2) return "Enter the bank name";
    return "";
  })();

  const handleConfirm = async () => {
    if (!reason || submittingRef.current) return;
    if (cancelStatus !== "ready" || !isCancelAllowed(eligibility)) return;
    if (chooseRefund && step === "reason") {
      if (refundOptions.length === 1) setRefundMethod(refundOptions[0] ?? null);
      setStep("refund");
      return;
    }
    if (chooseRefund && (!refundMethod || !refundOptions.includes(refundMethod))) {
      setFormError("Choose where the refund should go");
      return;
    }
    if (chooseRefund && refundMethod === "bank_transfer" && bankError) {
      setFormError(bankError);
      return;
    }
    setFormError("");
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await cancelOrder(
        orderId,
        reason,
        chooseRefund && refundMethod
          ? {
              method: refundMethod,
              bankAccount:
                refundMethod === "bank_transfer"
                  ? {
                      accountHolder: holder.trim(),
                      accountNumber: account.trim(),
                      ifsc: ifsc.trim().toUpperCase(),
                      bankName: bankName.trim(),
                    }
                  : undefined,
            }
          : undefined,
      );
      closeModal();
    } catch {
      // Toast + rollback live in OrdersContext.cancelOrder
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const confirmDisabled = !reason || submitting || cancelStatus !== "ready" || !isCancelAllowed(eligibility);

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={step === "refund" ? "Where should we refund?" : "Cancel order?"}
      footer={
        <div>
          {formError ? <p className="mb-2 text-[12px] font-semibold text-warn">{formError}</p> : null}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={step === "refund" ? () => { setFormError(""); setStep("reason"); } : handleClose}
              disabled={submitting}
              className="flex-1"
            >
              {step === "refund" ? "Back" : "Keep order"}
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                void handleConfirm();
              }}
              disabled={confirmDisabled}
              className="flex-1 border-warn bg-warn text-white hover:bg-warn/90 disabled:cursor-not-allowed disabled:border-transparent disabled:opacity-40"
            >
              {submitting ? "Cancelling…" : step === "reason" && chooseRefund ? "Continue" : "Confirm cancel"}
            </Button>
          </div>
        </div>
      }
    >
      {order ? (
        <p className="mb-2 text-[12px] font-semibold text-muted">{formatOrderRef(order)}</p>
      ) : null}

      {step === "reason" ? (
        <>
          <div className="mb-4 rounded-[13px] bg-accent-tint px-3.5 py-3 text-[12.5px] font-semibold leading-snug text-accent-dark">
            {cancellationNotice(eligibility, cancelStatus)}
            {cancelStatus === "ready" && isCancelAllowed(eligibility) ? (
              walletOnly
                ? " You paid with Selorg Wallet, so the refund goes back to your wallet."
                : chooseRefund
                  ? " You can choose a Selorg Wallet refund or an account refund."
                  : ""
            ) : null}
          </div>

          <p className="mb-3 text-sm font-extrabold">Why are you cancelling?</p>

          <div className="mb-5 flex flex-col gap-2.5" role="radiogroup" aria-label="Cancellation reason">
            {CANCEL_REASONS.map((r) => {
              const selected = reason === r;
              return (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={submitting}
                  onClick={() => setReason(r)}
                  className={cn(
                    "flex items-center gap-3 rounded-[13px] border-[1.5px] px-3.5 py-3 text-left transition-colors",
                    selected ? "border-accent bg-accent-tint" : "border-line hover:border-accent/50",
                  )}
                >
                  <span
                    className={cn(
                      "h-[18px] w-[18px] shrink-0 rounded-full border-2",
                      selected ? "border-accent bg-accent" : "border-line bg-white",
                    )}
                  />
                  <span className="text-[13.5px] font-semibold">{r}</span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <p className="mb-2 text-[12px] font-semibold leading-snug text-muted">
            {walletOnly
              ? "Orders paid with Selorg Wallet are refunded to your Selorg Wallet only."
              : "Account refunds go through Worldline to the bank, UPI, or card you paid with. Enter that account so the request matches."}
          </p>
          <div className="mb-2.5 flex flex-col gap-1.5" role="radiogroup" aria-label="Refund destination">
            {refundOptions.map((id) => {
              const { title, sub } = REFUND_OPTIONS[id];
              const selected = refundMethod === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={submitting}
                  onClick={() => {
                    setRefundMethod(id);
                    setFormError("");
                  }}
                  className={cn(
                    "flex items-start gap-2.5 rounded-[11px] border-[1.5px] px-2.5 py-2 text-left transition-colors",
                    selected ? "border-accent bg-accent-tint" : "border-line hover:border-accent/50",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 h-[18px] w-[18px] shrink-0 rounded-full border-2",
                      selected ? "border-accent bg-accent" : "border-line bg-white",
                    )}
                  />
                  <span>
                    <span className="block text-[13px] font-extrabold leading-tight">{title}</span>
                    <span className="mt-0.5 block text-[11.5px] font-semibold leading-snug text-muted">{sub}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {refundMethod === "bank_transfer" ? (
            <div className="mb-2 grid grid-cols-2 gap-2">
              <Field className="col-span-2" label="Account holder" value={holder} onChange={setHolder} autoComplete="name" />
              <Field label="Account number" value={account} onChange={setAccount} inputMode="numeric" autoComplete="off" />
              <Field label="Confirm number" value={confirmAccount} onChange={setConfirmAccount} inputMode="numeric" autoComplete="off" />
              <Field label="IFSC" value={ifsc} onChange={(value) => setIfsc(value.toUpperCase())} autoComplete="off" />
              <Field label="Bank name" value={bankName} onChange={setBankName} autoComplete="off" />
            </div>
          ) : null}
        </>
      )}
    </Modal>
  );
}

function Field({
  label,
  value,
  onChange,
  inputMode,
  autoComplete,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  inputMode?: "numeric" | "text";
  autoComplete?: string;
  className?: string;
}) {
  return (
    <label className={className}>
      <span className="mb-0.5 block text-[10.5px] font-bold text-muted">{label}</span>
      <input
        value={value}
        inputMode={inputMode}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-[9px] border border-line bg-white px-2.5 py-1.5 text-[13px] font-semibold outline-none focus:border-accent"
      />
    </label>
  );
}

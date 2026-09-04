"use client";

import { useCallback, useEffect, useState } from "react";
import { CreditCard, Loader2, Smartphone, Trash2 } from "lucide-react";
import {
  paymentMethodsService,
  type SavedPaymentMethod,
} from "@/services/paymentMethodsService";
import { useUI } from "@/context/UIContext";
import { Button } from "@/components/ui/Button";

export function PaymentsClient() {
  const { showToast } = useUI();
  const [methods, setMethods] = useState<SavedPaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [upiId, setUpiId] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await paymentMethodsService.list();
      setMethods(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load payment methods");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const addUpi = async () => {
    if (!upiId.trim()) {
      showToast("Enter a UPI ID");
      return;
    }
    setSaving(true);
    try {
      await paymentMethodsService.add({ type: "upi", upiId: upiId.trim() });
      setUpiId("");
      setShowAdd(false);
      await load();
      showToast("Payment method added");
    } catch {
      showToast("Could not add payment method");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await paymentMethodsService.remove(id);
      await load();
      showToast("Payment method removed");
    } catch {
      showToast("Could not remove payment method");
    }
  };

  const setDefault = async (id: string) => {
    try {
      await paymentMethodsService.setDefault(id);
      await load();
      showToast("Default payment method updated");
    } catch {
      showToast("Could not update default method");
    }
  };

  return (
    <div className="max-w-[560px] rounded-2xl border border-line bg-white p-6">
      <h2 className="mb-4 text-lg font-extrabold">Payment methods</h2>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
          <Loader2 size={18} className="animate-spin-slow" /> Loading…
        </div>
      ) : error ? (
        <div className="rounded-xl border border-[#ffd9cf] bg-[#fff2ef] p-4 text-sm font-semibold text-warn">
          {error}
        </div>
      ) : methods.length === 0 ? (
        <p className="mb-4 text-sm text-muted">No saved payment methods yet.</p>
      ) : (
        <div className="mb-4 flex flex-col gap-3">
          {methods.map((m) => {
            const Icon = m.type === "card" ? CreditCard : Smartphone;
            const sub =
              m.type === "upi"
                ? m.upiId
                : m.type === "card"
                  ? `•••• •••• •••• ${m.last4}`
                  : m.walletName ?? m.brand;
            return (
              <div key={m.id} className="flex items-center gap-3.5 rounded-[13px] border border-line p-4">
                <span className="flex w-7 justify-center text-accent-dark">
                  <Icon size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold capitalize">{m.type}</div>
                  <div className="truncate text-xs text-muted">{sub}</div>
                </div>
                {m.isDefault ? (
                  <span className="text-[11px] font-bold text-accent-dark">Default</span>
                ) : (
                  <button
                    onClick={() => void setDefault(m.id)}
                    className="text-[11px] font-bold text-accent-dark"
                  >
                    Set default
                  </button>
                )}
                <button
                  onClick={() => void remove(m.id)}
                  className="text-muted hover:text-warn"
                  aria-label="Remove"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {showAdd ? (
        <div className="mb-4 rounded-xl border border-line p-4">
          <label className="mb-2 block text-xs font-bold text-muted">UPI ID</label>
          <input
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="name@upi"
            className="mb-3 w-full rounded-xl border border-line px-3 py-2.5 text-sm outline-none focus:border-accent"
          />
          <div className="flex gap-2">
            <Button size="sm" disabled={saving} onClick={() => void addUpi()}>
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShowAdd(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowAdd(true)}
          className="w-full rounded-[13px] border-[1.5px] border-dashed border-accent p-3.5 text-[13.5px] font-bold text-accent-dark"
        >
          + Add UPI payment method
        </button>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { refundService, type RefundSummary } from "@/services/refundService";
import { formatMoney } from "@/lib/money";

export function RefundsClient() {
  const [refunds, setRefunds] = useState<RefundSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await refundService.list();
      setRefunds(result.refunds ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load refunds");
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

  return (
    <div className="max-w-[560px] rounded-2xl border border-line bg-white p-6">
      <h2 className="mb-4 text-lg font-extrabold">Refunds</h2>
      {loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : error ? (
        <p className="text-sm font-semibold text-warn">{error}</p>
      ) : refunds.length === 0 ? (
        <p className="text-sm text-muted">No refund requests yet.</p>
      ) : (
        <div className="flex flex-col divide-y divide-line">
          {refunds.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-3.5">
              <div>
                <div className="text-sm font-bold">Order #{r.orderNumber ?? r.orderId}</div>
                <div className="text-xs text-muted">{r.statusText ?? r.status}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-extrabold">{formatMoney(r.amount)}</div>
                <div className="text-[11px] text-muted">{new Date(r.date).toLocaleDateString("en-IN")}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import type { CancelCheckStatus, CancelEligibility } from "@/lib/cancellation";
import { orderService } from "@/services/orderService";

/** Loads server cancellation eligibility. Errors stay "not allowed". */
export function useCancelEligibility(orderId?: string, refreshKey?: string) {
  const [status, setStatus] = useState<CancelCheckStatus>(orderId ? "loading" : "idle");
  const [eligibility, setEligibility] = useState<CancelEligibility | null>(null);

  useEffect(() => {
    if (!orderId) {
      setStatus("idle");
      setEligibility(null);
      return;
    }
    let cancelled = false;
    setStatus("loading");
    setEligibility(null);
    void orderService
      .getCancelEligibility(orderId)
      .then((next) => {
        if (cancelled) return;
        setEligibility(next);
        setStatus("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setEligibility(null);
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [orderId, refreshKey]);

  return { status, eligibility };
}

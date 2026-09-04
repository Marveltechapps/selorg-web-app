"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { deliveryService, type DeliveryEstimate, type DeliveryFeeResult } from "@/services/deliveryService";
import { storeService, type AssignedStore } from "@/services/storeService";
import { useAddresses } from "./AddressContext";
import { useCart } from "./CartContext";
import { useAppConfig } from "./AppConfigContext";

export interface DeliveryState {
  loading: boolean;
  error: string | null;
  serviceable: boolean;
  store: AssignedStore | null;
  estimate: DeliveryEstimate | null;
  fee: DeliveryFeeResult | null;
  /** Human-readable ETA e.g. "10-15 mins" */
  promiseText: string | null;
  /** Minutes for display (midpoint of estimate) */
  estimatedMinutes: number | null;
  /** Delivery fee from backend (includes platform fee in totalFee) */
  deliveryFee: number;
  platformFee: number;
  freeDeliveryApplied: boolean;
}

const DEFAULT_STATE: DeliveryState = {
  loading: false,
  error: null,
  serviceable: true,
  store: null,
  estimate: null,
  fee: null,
  promiseText: null,
  estimatedMinutes: null,
  deliveryFee: 0,
  platformFee: 0,
  freeDeliveryApplied: false,
};

interface DeliveryContextValue extends DeliveryState {
  refresh: () => Promise<void>;
}

const DeliveryContext = createContext<DeliveryContextValue | null>(null);

export function DeliveryProvider({ children }: { children: ReactNode }) {
  const { addresses, selectedAddr } = useAddresses();
  const { lines, totals } = useCart();
  const { pricing } = useAppConfig();
  const [state, setState] = useState<DeliveryState>(DEFAULT_STATE);

  const selectedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddr),
    [addresses, selectedAddr],
  );

  const refresh = useCallback(async () => {
    if (!selectedAddress?.latitude || !selectedAddress?.longitude) {
      setState((s) => ({
        ...s,
        loading: false,
        promiseText: null,
        estimatedMinutes: null,
        deliveryFee: totals.sub >= pricing.freeDeliveryThreshold ? 0 : pricing.deliveryFee,
        platformFee: 0,
        freeDeliveryApplied: totals.sub >= pricing.freeDeliveryThreshold,
      }));
      return;
    }

    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const assign = await storeService.assignStore(
        selectedAddress.latitude,
        selectedAddress.longitude,
      );

      if (!assign.serviceable) {
        setState({
          ...DEFAULT_STATE,
          loading: false,
          serviceable: false,
          error: assign.message,
          deliveryFee: pricing.deliveryFee,
        });
        return;
      }

      const storeId = assign.store.id;
      const [estimate, fee] = await Promise.all([
        deliveryService.getEstimate({
          storeId,
          latitude: selectedAddress.latitude,
          longitude: selectedAddress.longitude,
          cartItemCount: lines.reduce((n, l) => n + l.qty, 0) || 1,
        }),
        deliveryService.getFee({
          storeId,
          latitude: selectedAddress.latitude,
          longitude: selectedAddress.longitude,
          orderTotal: totals.sub,
        }),
      ]);

      setState({
        loading: false,
        error: null,
        serviceable: true,
        store: assign.store,
        estimate,
        fee,
        promiseText: estimate.promiseText,
        estimatedMinutes: estimate.estimatedMinutes,
        deliveryFee: fee.deliveryFee,
        platformFee: fee.platformFee,
        freeDeliveryApplied: fee.freeDeliveryApplied,
      });
    } catch (err) {
      setState((s) => ({
        ...s,
        loading: false,
        error: err instanceof Error ? err.message : "Could not calculate delivery",
        deliveryFee: totals.sub >= pricing.freeDeliveryThreshold ? 0 : pricing.deliveryFee,
        freeDeliveryApplied: totals.sub >= pricing.freeDeliveryThreshold,
      }));
    }
  }, [selectedAddress, lines, totals.sub, pricing]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <DeliveryContext.Provider value={{ ...state, refresh }}>
      {children}
    </DeliveryContext.Provider>
  );
}

export function useDelivery(): DeliveryContextValue {
  const ctx = useContext(DeliveryContext);
  if (!ctx) throw new Error("useDelivery must be used within a DeliveryProvider");
  return ctx;
}

/** Hook for guest users without full delivery context — returns static bootstrap pricing only. */
export function useDeliveryEtaLabel(fallbackMinutes?: number): string | null {
  const ctx = useContext(DeliveryContext);
  if (ctx?.promiseText) return ctx.promiseText;
  if (ctx?.estimatedMinutes != null) return `${ctx.estimatedMinutes} min`;
  if (fallbackMinutes != null) return `${fallbackMinutes} min`;
  return null;
}

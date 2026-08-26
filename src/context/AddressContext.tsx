"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { detectLocation as detectLocationService } from "@/services/locationService";
import { SEED_ADDRESSES } from "@/lib/data/seed";
import type { Address, AddressFormValues } from "@/types";
import { useUI } from "./UIContext";
import { useAccountReset } from "./AccountResetContext";

interface AddressContextValue {
  addresses: Address[];
  selectedAddr: string | null;
  selectAddr: (id: string) => void;
  addAddress: (values: AddressFormValues) => void;
  updateAddress: (id: string, values: AddressFormValues) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  locOpen: boolean;
  setLocOpen: (open: boolean) => void;
  locQuery: string;
  setLocQuery: (query: string) => void;
  locDetecting: boolean;
  detectLocation: () => Promise<void>;
}

const AddressContext = createContext<AddressContextValue | null>(null);

export function AddressProvider({ children }: { children: ReactNode }) {
  const { showToast } = useUI();
  const { resetToken } = useAccountReset();
  const [addresses, setAddresses] = useState<Address[]>(SEED_ADDRESSES);
  const [selectedAddr, setSelectedAddr] = useState<string | null>(
    SEED_ADDRESSES.find((a) => a.def)?.id ?? SEED_ADDRESSES[0]?.id ?? null,
  );
  const [locOpen, setLocOpen] = useState(false);
  const [locQuery, setLocQuery] = useState("");
  const [locDetecting, setLocDetecting] = useState(false);

  // A fresh signup starts with no saved addresses. Adjusting state during render (rather than
  // in an effect) mirrors React's recommended pattern for reacting to an external signal change.
  const [handledResetToken, setHandledResetToken] = useState(resetToken);
  if (resetToken !== handledResetToken) {
    setHandledResetToken(resetToken);
    setAddresses([]);
    setSelectedAddr(null);
  }

  const selectAddr = useCallback((id: string) => setSelectedAddr(id), []);

  const addAddress = useCallback(
    (values: AddressFormValues) => {
      const id = `a${Date.now()}`;
      const isFirst = addresses.length === 0;
      setAddresses((prev) => [...prev, { id, def: isFirst, ...values }]);
      if (isFirst) setSelectedAddr(id);
      showToast("Address added");
    },
    [addresses.length, showToast],
  );

  const updateAddress = useCallback(
    (id: string, values: AddressFormValues) => {
      setAddresses((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...values } : a)),
      );
      showToast("Address updated");
    },
    [showToast],
  );

  const deleteAddress = useCallback(
    (id: string) => {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      setSelectedAddr((prev) => (prev === id ? null : prev));
      showToast("Address removed");
    },
    [showToast],
  );

  const setDefaultAddress = useCallback((id: string) => {
    setAddresses((prev) => prev.map((a) => ({ ...a, def: a.id === id })));
  }, []);

  const detectLocation = useCallback(async () => {
    setLocDetecting(true);
    await detectLocationService();
    setLocDetecting(false);
    const fallback = addresses.find((a) => a.def) ?? addresses[0];
    if (fallback) setSelectedAddr(fallback.id);
    setLocOpen(false);
  }, [addresses]);

  return (
    <AddressContext.Provider
      value={{
        addresses,
        selectedAddr,
        selectAddr,
        addAddress,
        updateAddress,
        deleteAddress,
        setDefaultAddress,
        locOpen,
        setLocOpen,
        locQuery,
        setLocQuery,
        locDetecting,
        detectLocation,
      }}
    >
      {children}
    </AddressContext.Provider>
  );
}

export function useAddresses(): AddressContextValue {
  const ctx = useContext(AddressContext);
  if (!ctx) throw new Error("useAddresses must be used within an AddressProvider");
  return ctx;
}

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { detectLocation as detectLocationService } from "@/services/locationService";
import * as addressService from "@/services/addressService";
import { getToken, onAuthChange } from "@/services/session";
import { SEED_ADDRESSES } from "@/lib/data/seed";
import type { Address, AddressFormValues } from "@/types";
import { useUI } from "./UIContext";
import { useAccountReset } from "./AccountResetContext";

interface AddressContextValue {
  addresses: Address[];
  loading: boolean;
  selectedAddr: string | null;
  selectAddr: (id: string) => void;
  addAddress: (values: AddressFormValues) => Promise<void>;
  updateAddress: (id: string, values: AddressFormValues) => Promise<void>;
  deleteAddress: (id: string) => Promise<void>;
  setDefaultAddress: (id: string) => Promise<void>;
  locOpen: boolean;
  setLocOpen: (open: boolean) => void;
  locQuery: string;
  setLocQuery: (query: string) => void;
  locDetecting: boolean;
  detectLocation: () => Promise<void>;
}

const AddressContext = createContext<AddressContextValue | null>(null);

// Guest (not-logged-in) addresses persist locally only — there's no account to
// save them against yet. Once the user logs in, the real backend list takes over.
const GUEST_STORAGE_KEY = "selorg_guest_addresses";

function loadGuestAddresses(): Address[] {
  if (typeof window === "undefined") return SEED_ADDRESSES;
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Address[]) : SEED_ADDRESSES;
  } catch {
    return SEED_ADDRESSES;
  }
}

function saveGuestAddresses(addresses: Address[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(addresses));
  } catch {
    /* ignore quota/availability errors */
  }
}

export function AddressProvider({ children }: { children: ReactNode }) {
  const { showToast } = useUI();
  const { resetToken } = useAccountReset();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedAddr, setSelectedAddr] = useState<string | null>(null);
  const [locOpen, setLocOpen] = useState(false);
  const [locQuery, setLocQuery] = useState("");
  const [locDetecting, setLocDetecting] = useState(false);

  const selectDefault = useCallback((list: Address[]) => {
    setSelectedAddr((prev) => {
      if (prev && list.some((a) => a.id === prev)) return prev;
      return list.find((a) => a.def)?.id ?? list[0]?.id ?? null;
    });
  }, []);

  // Load addresses from the backend when signed in; from local storage otherwise.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (getToken()) {
        setLoading(true);
        try {
          const list = await addressService.listAddresses();
          if (cancelled) return;
          setAddresses(list);
          selectDefault(list);
        } catch {
          if (!cancelled) showToast("Could not load your saved addresses");
        } finally {
          if (!cancelled) setLoading(false);
        }
      } else {
        const list = loadGuestAddresses();
        setAddresses(list);
        selectDefault(list);
      }
    };

    load();
    const unsubscribe = onAuthChange(load);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [selectDefault, showToast]);

  // A fresh signup starts with no saved addresses. Adjusting state during render (rather than
  // in an effect) mirrors React's recommended pattern for reacting to an external signal change.
  const [handledResetToken, setHandledResetToken] = useState(resetToken);
  if (resetToken !== handledResetToken) {
    setHandledResetToken(resetToken);
    if (!getToken()) {
      setAddresses([]);
      setSelectedAddr(null);
      saveGuestAddresses([]);
    }
  }

  const selectAddr = useCallback((id: string) => setSelectedAddr(id), []);

  const addAddress = useCallback(
    async (values: AddressFormValues) => {
      if (getToken()) {
        try {
          const created = await addressService.createAddress(values);
          setAddresses((prev) => {
            const next = [...prev, created];
            if (created.def) return next.map((a) => ({ ...a, def: a.id === created.id }));
            return next;
          });
          setSelectedAddr((prev) => prev ?? created.id);
          showToast("Address added");
        } catch {
          showToast("Could not add address");
        }
        return;
      }
      setAddresses((prev) => {
        const id = `a${Date.now()}`;
        const isFirst = prev.length === 0;
        const next = [...prev, { id, def: isFirst, line: "", area: "", ...values }];
        saveGuestAddresses(next);
        if (isFirst) setSelectedAddr(id);
        return next;
      });
      showToast("Address added");
    },
    [showToast],
  );

  const updateAddress = useCallback(
    async (id: string, values: AddressFormValues) => {
      if (getToken()) {
        try {
          const updated = await addressService.updateAddress(id, values);
          setAddresses((prev) => prev.map((a) => (a.id === id ? updated : a)));
          showToast("Address updated");
        } catch {
          showToast("Could not update address");
        }
        return;
      }
      setAddresses((prev) => {
        const next = prev.map((a) => (a.id === id ? { ...a, ...values } : a));
        saveGuestAddresses(next);
        return next;
      });
      showToast("Address updated");
    },
    [showToast],
  );

  const deleteAddress = useCallback(
    async (id: string) => {
      if (getToken()) {
        try {
          await addressService.deleteAddress(id);
          setAddresses((prev) => prev.filter((a) => a.id !== id));
          setSelectedAddr((prev) => (prev === id ? null : prev));
          showToast("Address removed");
        } catch {
          showToast("Could not remove address");
        }
        return;
      }
      setAddresses((prev) => {
        const next = prev.filter((a) => a.id !== id);
        saveGuestAddresses(next);
        return next;
      });
      setSelectedAddr((prev) => (prev === id ? null : prev));
      showToast("Address removed");
    },
    [showToast],
  );

  const setDefaultAddress = useCallback(
    async (id: string) => {
      if (getToken()) {
        try {
          await addressService.setDefaultAddress(id);
          setAddresses((prev) => prev.map((a) => ({ ...a, def: a.id === id })));
        } catch {
          showToast("Could not set default address");
        }
        return;
      }
      setAddresses((prev) => {
        const next = prev.map((a) => ({ ...a, def: a.id === id }));
        saveGuestAddresses(next);
        return next;
      });
    },
    [showToast],
  );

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
        loading,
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

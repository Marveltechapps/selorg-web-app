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
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Address[]) : [];
  } catch {
    return [];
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
  /** Last GPS/IP coords — attached to new addresses when the form has no pin. */
  const [pendingCoords, setPendingCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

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
      const withCoords: AddressFormValues = {
        ...values,
        latitude: values.latitude ?? pendingCoords?.latitude,
        longitude: values.longitude ?? pendingCoords?.longitude,
      };
      if (getToken()) {
        try {
          const created = await addressService.createAddress(withCoords);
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
        const line = [withCoords.line1, withCoords.line2].filter(Boolean).join(", ");
        const area = [
          withCoords.landmark,
          [withCoords.city, withCoords.state].filter(Boolean).join(", "),
          withCoords.pincode,
        ]
          .filter(Boolean)
          .join(" · ");
        const next = [
          ...prev,
          {
            id,
            def: isFirst,
            line,
            area,
            type: withCoords.type,
            line1: withCoords.line1,
            line2: withCoords.line2,
            landmark: withCoords.landmark,
            city: withCoords.city,
            state: withCoords.state,
            pincode: withCoords.pincode,
            latitude: withCoords.latitude,
            longitude: withCoords.longitude,
          },
        ];
        saveGuestAddresses(next);
        if (isFirst) setSelectedAddr(id);
        return next;
      });
      showToast("Address added");
    },
    [pendingCoords, showToast],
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
    try {
      const coords = await detectLocationService();
      if (!coords) {
        showToast("Could not detect your location");
        return;
      }
      setPendingCoords({ latitude: coords.latitude, longitude: coords.longitude });

      // Persist pin onto the currently selected address so DeliveryContext can
      // call /store/assign + /delivery/estimate without waiting for a form edit.
      const targetId = selectedAddr ?? addresses.find((a) => a.def)?.id ?? addresses[0]?.id;
      if (targetId) {
        const addr = addresses.find((a) => a.id === targetId);
        if (addr) {
          const values: AddressFormValues = {
            type: addr.type,
            line1: addr.line1,
            line2: addr.line2,
            landmark: addr.landmark,
            city: addr.city,
            state: addr.state,
            pincode: addr.pincode,
            latitude: coords.latitude,
            longitude: coords.longitude,
          };
          if (getToken()) {
            try {
              const updated = await addressService.updateAddress(targetId, values);
              setAddresses((prev) => prev.map((a) => (a.id === targetId ? updated : a)));
              setSelectedAddr(targetId);
              showToast("Location saved to your delivery address");
              return;
            } catch {
              showToast("Location detected, but could not update the address");
              return;
            }
          }
          setAddresses((prev) => {
            const next = prev.map((a) =>
              a.id === targetId
                ? { ...a, latitude: coords.latitude, longitude: coords.longitude }
                : a,
            );
            saveGuestAddresses(next);
            return next;
          });
          setSelectedAddr(targetId);
          showToast("Location saved to your delivery address");
          return;
        }
      }
      showToast(`Location detected (${coords.latitude.toFixed(2)}, ${coords.longitude.toFixed(2)})`);
    } finally {
      setLocDetecting(false);
      setLocOpen(false);
    }
  }, [addresses, selectedAddr, showToast]);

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

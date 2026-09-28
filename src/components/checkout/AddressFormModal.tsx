"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { useAddresses } from "@/context/AddressContext";
import { useUI } from "@/context/UIContext";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { AddressFormValues, AddressType } from "@/types";
import { isValidLatitude, isValidLongitude, geocodeAddressQuery, lookupPincode } from "@/services/locationService";
import { isValidAddressLine, isValidPincode, isValidPlaceName } from "@/lib/validation";
import { storeService } from "@/services/storeService";
import type { LocationMapSelection } from "./LocationMapPicker";

const LocationMapPicker = dynamic(
  () => import("./LocationMapPicker").then((m) => m.LocationMapPicker),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[220px] items-center justify-center rounded-xl border border-line bg-[#f7f7f2] text-sm text-muted sm:h-[260px]">
        Loading map…
      </div>
    ),
  },
);

const TYPES: AddressType[] = ["Home", "Work", "Other"];
const EMPTY: AddressFormValues = {
  type: "Home",
  line1: "",
  line2: "",
  landmark: "",
  city: "",
  state: "",
  pincode: "",
};

function isValidCoordPair(lat: unknown, lng: unknown): boolean {
  return isValidLatitude(lat) && isValidLongitude(lng);
}

export function AddressFormModal() {
  const { modal, closeModal, showToast } = useUI();
  const { addresses, addAddress, updateAddress } = useAddresses();
  const open = modal?.type === "address";
  const editingId = open ? modal.addressId : undefined;
  const draft = open ? modal.draft : undefined;
  const editing = editingId ? addresses.find((a) => a.id === editingId) : undefined;

  const [values, setValues] = useState<AddressFormValues>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pinStatus, setPinStatus] = useState<"idle" | "loading" | "miss">("idle");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof AddressFormValues, string>>>({});
  const pinLookup = useRef(0);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const instanceKey = open
    ? `${editingId ?? "new"}:${draft?.latitude ?? ""}:${draft?.longitude ?? ""}:${draft?.line1 ?? ""}:${draft?.line2 ?? ""}`
    : null;

  if (open && instanceKey !== loadedFor) {
    setLoadedFor(instanceKey);
    setFormError(null);
    setPinStatus("idle");
    setFieldErrors({});
    setValues(
      editing
        ? {
            type: editing.type,
            line1: editing.line1,
            line2: editing.line2,
            landmark: editing.landmark,
            city: editing.city,
            state: editing.state,
            pincode: editing.pincode,
            latitude: editing.latitude,
            longitude: editing.longitude,
          }
        : {
            ...EMPTY,
            ...draft,
            type: (draft?.type as AddressType) || "Home",
            line1: draft?.line1 || "",
            line2: draft?.line2 || "",
            landmark: draft?.landmark || "",
            city: draft?.city || "",
            state: draft?.state || "",
            pincode: draft?.pincode || "",
            latitude: draft?.latitude,
            longitude: draft?.longitude,
          },
    );
  }

  const setField = (field: keyof AddressFormValues, value: string) => {
    setValues((s) => ({ ...s, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };

  const onPincode = (raw: string) => {
    const pin = raw.replace(/\D/g, "").slice(0, 6);
    setField("pincode", pin);
    if (pin.length !== 6) {
      pinLookup.current += 1;
      setPinStatus("idle");
      return;
    }
    const token = ++pinLookup.current;
    setPinStatus("loading");
    void lookupPincode(pin).then((found) => {
      if (pinLookup.current !== token) return;
      if (!found || (!found.city && !found.state)) {
        setPinStatus("miss");
        return;
      }
      setPinStatus("idle");
      setValues((current) => {
        if (current.pincode !== pin) return current;
        return {
          ...current,
          city: found.city || current.city,
          state: found.state || current.state,
          line2: current.line2.trim() ? current.line2 : found.area || current.line2,
        };
      });
    });
  };

  const onMapChange = (selection: LocationMapSelection) => {
    setValues((s) => {
      const hasGeo = Boolean(
        selection.city || selection.state || selection.pincode || selection.line2 || selection.line1,
      );
      return {
        ...s,
        latitude: selection.latitude,
        longitude: selection.longitude,
        // Keep typed house/flat when geocoder has no street/premise for the pin.
        line1: selection.line1 || s.line1,
        ...(hasGeo
          ? {
              line2: selection.line2,
              city: selection.city || s.city,
              state: selection.state || s.state,
              pincode: selection.pincode || s.pincode,
            }
          : {}),
      };
    });
    setFormError(null);
  };

  const save = async () => {
    const errors: Partial<Record<keyof AddressFormValues, string>> = {};
    if (!isValidAddressLine(values.line1)) errors.line1 = "Enter a house number and street (at least 3 characters).";
    if (!isValidAddressLine(values.line2)) errors.line2 = "Enter the area or locality.";
    if (values.landmark.trim() && values.landmark.trim().length > 80) {
      errors.landmark = "Landmark must be 80 characters or less.";
    }
    if (!isValidPlaceName(values.city)) errors.city = "Enter a valid city.";
    if (!isValidPlaceName(values.state)) errors.state = "Enter a valid state.";
    if (!isValidPincode(values.pincode)) errors.pincode = "Enter a valid 6-digit PIN code.";
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const msg = "Check the highlighted address fields.";
      setFormError(msg);
      showToast(msg);
      return;
    }
    setFieldErrors({});
    setSaving(true);
    setFormError(null);
    try {
      let lat = values.latitude;
      let lng = values.longitude;
      if (!isValidCoordPair(lat, lng)) {
        const query = [values.line1, values.line2, values.city, values.state, values.pincode]
          .map((part) => part.trim())
          .filter(Boolean)
          .join(", ");
        const resolved = await geocodeAddressQuery(query);
        if (resolved && isValidCoordPair(resolved.latitude, resolved.longitude)) {
          lat = resolved.latitude;
          lng = resolved.longitude;
          setValues((s) => ({
            ...s,
            latitude: resolved.latitude,
            longitude: resolved.longitude,
            city: s.city || resolved.city,
            state: s.state || resolved.state,
            pincode: s.pincode || resolved.pincode,
          }));
        } else {
          const msg =
            "Select a location on the map (or search / use current location) before saving. Delivery needs a map pin.";
          setFormError(msg);
          showToast(msg);
          return;
        }
      }
      const check = await storeService.assignStore(lat!, lng!);
      if (!check.serviceable) {
        const msg =
          check.message ||
          "We don't deliver to this location yet. Pick an address inside our service area.";
        setFormError(msg);
        showToast(msg);
        return;
      }
      const payload = { ...values, latitude: lat, longitude: lng };
      if (editingId) {
        await updateAddress(editingId, payload);
      } else {
        await addAddress(payload);
      }
      closeModal();
    } catch {
      showToast("Could not save address. Please try again.");
      setFormError("Save failed. Your location was not stored.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={closeModal}
      title={editingId ? "Edit address" : "Add new address"}
      className="max-w-[min(100%,28rem)] sm:max-w-xl"
    >
      <div className="flex max-h-[min(80dvh,720px)] flex-col">
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain pr-0.5 sm:gap-3.5">
          <LocationMapPicker
            latitude={values.latitude}
            longitude={values.longitude}
            onChange={onMapChange}
          />

          <div className="flex gap-2">
            {TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setField("type", t)}
                className={cn(
                  "min-w-0 flex-1 rounded-[10px] border-[1.5px] px-1 py-2 text-xs font-bold sm:text-sm",
                  values.type === t ? "border-accent bg-accent-tint text-accent-dark" : "border-line",
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <Input
            label="Address line 1"
            maxLength={120}
            autoComplete="address-line1"
            value={values.line1}
            error={fieldErrors.line1}
            aria-invalid={Boolean(fieldErrors.line1)}
            onChange={(e) => setField("line1", e.target.value)}
            placeholder="House no., street"
          />
          <Input
            label="Area"
            maxLength={120}
            autoComplete="address-line2"
            value={values.line2}
            error={fieldErrors.line2}
            aria-invalid={Boolean(fieldErrors.line2)}
            onChange={(e) => setField("line2", e.target.value)}
            placeholder="e.g. Adyar"
          />
          <Input
            label="Landmark (optional)"
            maxLength={80}
            value={values.landmark}
            error={fieldErrors.landmark}
            aria-invalid={Boolean(fieldErrors.landmark)}
            onChange={(e) => setField("landmark", e.target.value)}
            placeholder="Near park, opposite temple…"
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input
              label="City"
              maxLength={40}
              autoComplete="address-level2"
              value={values.city}
              error={fieldErrors.city}
              aria-invalid={Boolean(fieldErrors.city)}
              onChange={(e) => setField("city", e.target.value)}
            />
            <Input
              label="State"
              maxLength={40}
              autoComplete="address-level1"
              value={values.state}
              error={fieldErrors.state}
              aria-invalid={Boolean(fieldErrors.state)}
              onChange={(e) => setField("state", e.target.value)}
            />
          </div>
          <Input
            label="PIN code"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            value={values.pincode}
            error={fieldErrors.pincode}
            aria-invalid={Boolean(fieldErrors.pincode)}
            onChange={(e) => onPincode(e.target.value)}
            placeholder="6-digit PIN"
          />
          {pinStatus === "loading" ? (
            <p className="-mt-1 text-[12px] font-semibold text-muted">Finding city and state…</p>
          ) : null}
          {pinStatus === "miss" ? (
            <p className="-mt-1 text-[12px] font-semibold text-warn">
              No city found for this PIN. Enter city and state manually.
            </p>
          ) : null}

          {isValidCoordPair(values.latitude, values.longitude) ? (
            <p className="break-all font-mono text-[10px] text-muted sm:text-[11px]">
              Lat {values.latitude!.toFixed(6)} · Lng {values.longitude!.toFixed(6)}
            </p>
          ) : (
            <p className="rounded-xl bg-accent-tint px-3 py-2 text-[12.5px] font-semibold text-accent-dark">
              Delivery needs a map pin. Search above, tap the map, or use current location — we&apos;ll
              also try to locate a typed PIN or area when you save.
            </p>
          )}

          {formError ? (
            <p role="alert" className="text-[12.5px] font-semibold text-warn">
              {formError}
            </p>
          ) : null}
        </div>

        <div className="shrink-0 border-t border-line pt-3 sm:pt-3.5">
          <Button
            onClick={() => void save()}
            disabled={saving}
            className="w-full max-w-full"
          >
            {saving ? "Saving…" : editingId ? "Save address" : "Select & save address"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

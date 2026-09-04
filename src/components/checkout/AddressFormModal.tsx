"use client";

import { useState } from "react";
import { useAddresses } from "@/context/AddressContext";
import { useUI } from "@/context/UIContext";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { AddressFormValues, AddressType } from "@/types";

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

export function AddressFormModal() {
  const { modal, closeModal } = useUI();
  const { addresses, addAddress, updateAddress } = useAddresses();
  const open = modal?.type === "address";
  const editingId = open ? modal.addressId : undefined;
  const editing = editingId ? addresses.find((a) => a.id === editingId) : undefined;

  const [values, setValues] = useState<AddressFormValues>(EMPTY);
  const [saving, setSaving] = useState(false);
  // Tracks which modal "instance" `values` was last reset for, so switching between
  // add/edit (or opening again) resets the form during render rather than via an effect.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const instanceKey = open ? (editingId ?? "new") : null;

  if (open && instanceKey !== loadedFor) {
    setLoadedFor(instanceKey);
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
        : EMPTY,
    );
  }

  const setField = (field: keyof AddressFormValues, value: string) =>
    setValues((s) => ({ ...s, [field]: value }));

  const save = async () => {
    if (!values.line1.trim() || !values.city.trim()) return;
    setSaving(true);
    try {
      if (editingId) {
        await updateAddress(editingId, values);
      } else {
        await addAddress(values);
      }
      closeModal();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={closeModal} title={editingId ? "Edit address" : "Add new address"}>
      <div className="flex flex-col gap-3.5">
        <div className="flex gap-2">
          {TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setField("type", t)}
              className={cn(
                "flex-1 rounded-[10px] border-[1.5px] py-2 text-sm font-bold",
                values.type === t ? "border-accent bg-accent-tint text-accent-dark" : "border-line",
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <Input
          label="Address line 1"
          value={values.line1}
          onChange={(e) => setField("line1", e.target.value)}
          placeholder="House no., street, area"
        />
        <Input
          label="Address line 2 (optional)"
          value={values.line2}
          onChange={(e) => setField("line2", e.target.value)}
        />
        <Input
          label="Landmark (optional)"
          value={values.landmark}
          onChange={(e) => setField("landmark", e.target.value)}
        />
        <div className="flex gap-3">
          <Input label="City" value={values.city} onChange={(e) => setField("city", e.target.value)} />
          <Input label="State" value={values.state} onChange={(e) => setField("state", e.target.value)} />
        </div>
        <Input label="PIN code" value={values.pincode} onChange={(e) => setField("pincode", e.target.value)} />
        <Button onClick={save} disabled={saving} className="mt-1 w-full">
          {saving ? "Saving…" : "Save address"}
        </Button>
      </div>
    </Modal>
  );
}

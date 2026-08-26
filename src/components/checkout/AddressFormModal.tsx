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
const EMPTY: AddressFormValues = { type: "Home", name: "", line: "", area: "", phone: "" };

export function AddressFormModal() {
  const { modal, closeModal } = useUI();
  const { addresses, addAddress, updateAddress } = useAddresses();
  const open = modal?.type === "address";
  const editingId = open ? modal.addressId : undefined;
  const editing = editingId ? addresses.find((a) => a.id === editingId) : undefined;

  const [values, setValues] = useState<AddressFormValues>(EMPTY);
  // Tracks which modal "instance" `values` was last reset for, so switching between
  // add/edit (or opening again) resets the form during render rather than via an effect.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const instanceKey = open ? (editingId ?? "new") : null;

  if (open && instanceKey !== loadedFor) {
    setLoadedFor(instanceKey);
    setValues(editing ?? EMPTY);
  }

  const setField = (field: keyof AddressFormValues, value: string) =>
    setValues((s) => ({ ...s, [field]: value }));

  const save = () => {
    if (!values.name.trim() || !values.line.trim() || !values.area.trim() || !values.phone.trim()) {
      return;
    }
    if (editingId) {
      updateAddress(editingId, values);
    } else {
      addAddress(values);
    }
    closeModal();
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
        <Input label="Full name" value={values.name} onChange={(e) => setField("name", e.target.value)} />
        <Input
          label="Address line"
          value={values.line}
          onChange={(e) => setField("line", e.target.value)}
          placeholder="House no., street"
        />
        <Input
          label="Area / City / PIN"
          value={values.area}
          onChange={(e) => setField("area", e.target.value)}
        />
        <Input label="Phone" value={values.phone} onChange={(e) => setField("phone", e.target.value)} />
        <Button onClick={save} className="mt-1 w-full">
          Save address
        </Button>
      </div>
    </Modal>
  );
}

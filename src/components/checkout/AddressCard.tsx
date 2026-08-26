import { Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Address } from "@/types";

export function AddressCard({
  address,
  selected,
  onSelect,
  onEdit,
  onDelete,
  onSetDefault,
}: {
  address: Address;
  selected?: boolean;
  onSelect?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onSetDefault?: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={cn(
        "flex flex-col gap-1.5 rounded-2xl border-[1.5px] p-4",
        onSelect && "cursor-pointer",
        selected ? "border-accent bg-accent-tint" : "border-line bg-white",
      )}
    >
      <div className="flex items-center justify-between">
        <span className="rounded-md bg-black/5 px-2 py-0.5 text-[11px] font-extrabold uppercase">
          {address.type}
        </span>
        {address.def ? (
          <span className="text-[11px] font-bold text-accent-dark">Default</span>
        ) : onSetDefault ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSetDefault();
            }}
            className="text-[11px] font-bold text-muted hover:text-accent-dark"
          >
            Set default
          </button>
        ) : null}
      </div>
      <span className="text-sm font-bold">{address.name}</span>
      <span className="text-xs text-muted">{address.line}, {address.area}</span>
      <span className="text-xs text-muted">{address.phone}</span>

      {onEdit || onDelete ? (
        <div className="mt-1.5 flex gap-4">
          {onEdit ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="flex items-center gap-1 text-xs font-bold text-accent-dark"
            >
              <Pencil size={12} /> Edit
            </button>
          ) : null}
          {onDelete ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="flex items-center gap-1 text-xs font-bold text-warn"
            >
              <Trash2 size={12} /> Delete
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

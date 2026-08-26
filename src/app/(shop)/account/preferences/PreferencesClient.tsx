"use client";

import { usePreferences } from "@/context/PreferencesContext";
import { Switch } from "@/components/ui/Switch";

const ROWS: { key: "veg" | "offers"; title: string; sub: string }[] = [
  { key: "veg", title: "Show organic-only", sub: "Prioritise certified organic products" },
  { key: "offers", title: "Personalised deals", sub: "Recommend offers based on my orders" },
];

export function PreferencesClient() {
  const { prefs, togglePref } = usePreferences();

  return (
    <div className="max-w-[560px] rounded-2xl border border-line bg-white p-6">
      <h2 className="mb-4 text-lg font-extrabold">Preferences</h2>
      <div className="flex flex-col">
        {ROWS.map((row) => (
          <div key={row.key} className="flex items-center justify-between border-b border-line py-3.5 last:border-b-0">
            <div>
              <div className="text-sm font-bold">{row.title}</div>
              <div className="mt-0.5 text-xs text-muted">{row.sub}</div>
            </div>
            <Switch checked={prefs[row.key]} onChange={() => togglePref(row.key)} />
          </div>
        ))}
      </div>
    </div>
  );
}

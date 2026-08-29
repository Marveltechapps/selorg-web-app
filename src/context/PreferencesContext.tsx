"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

export interface Preferences {
  veg: boolean;
  offers: boolean;
  sms: boolean;
  whatsapp: boolean;
}

const INITIAL_PREFS: Preferences = { veg: true, offers: true, sms: false, whatsapp: true };

interface PreferencesContextValue {
  prefs: Preferences;
  togglePref: (key: keyof Preferences) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(INITIAL_PREFS);

  const togglePref = useCallback((key: keyof Preferences) => {
    setPrefs((s) => ({ ...s, [key]: !s[key] }));
  }, []);

  return (
    <PreferencesContext.Provider value={{ prefs, togglePref }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used within a PreferencesProvider");
  return ctx;
}

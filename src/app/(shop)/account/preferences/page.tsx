import type { Metadata } from "next";
import { PreferencesClient } from "./PreferencesClient";

export const metadata: Metadata = { title: "Preferences" };

export default function PreferencesPage() {
  return <PreferencesClient />;
}

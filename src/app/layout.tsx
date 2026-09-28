import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { version as reactVersion } from "react";
import nextPackage from "next/package.json";
import "./globals.css";
import { AppProviders } from "@/context/AppProviders";
import { Toast } from "@/components/ui/Toast";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { ModalHost } from "@/components/layout/ModalHost";
import { reactStreamingPatchScript } from "@/lib/reactStreamingPatch";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Selorg · Organic groceries delivered in minutes",
    template: "%s · Selorg",
  },
  description:
    "Certified organic fruits, vegetables, dairy, and pantry staples delivered fresh to your door in minutes.",
};

/**
 * Must run before React's inline `$RS` assign. Kept as a plain <head> script
 * (not next/script): React 19 warns when a Client Component renders <script>.
 * Omitted outside react 19.2 / next 16.3 so a newer runtime can install its own `$RS`.
 */
const REACT_STREAMING_PATCH = reactStreamingPatchScript(reactVersion, nextPackage.version);

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={plusJakarta.variable} suppressHydrationWarning>
      {REACT_STREAMING_PATCH ? (
        <head>
          <script dangerouslySetInnerHTML={{ __html: REACT_STREAMING_PATCH }} />
        </head>
      ) : null}
      <body className="font-sans antialiased" suppressHydrationWarning>
        <AppProviders>
          {children}
          <CartDrawer />
          <ModalHost />
          <Toast />
        </AppProviders>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import { version as reactVersion } from "react";
import nextPackage from "next/package.json";
import "./globals.css";
import { AppProviders } from "@/context/AppProviders";
import { Toast } from "@/components/ui/Toast";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { ModalHost } from "@/components/layout/ModalHost";
import { reactStreamingPatchScript } from "@/lib/reactStreamingPatch";

const plusJakarta = localFont({
  src: [
    { path: "../../node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../../node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-800-normal.woff2", weight: "800", style: "normal" },
  ],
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
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#034703",
};

/**
 * Must run before React's inline `$RS` assign. Kept as a plain <head> script
 * (not next/script): React 19 warns when a Client Component renders <script>.
 * Omitted outside react 19.2 / next 16.3 so a newer runtime can install its own `$RS`.
 */
const REACT_STREAMING_PATCH = reactStreamingPatchScript(reactVersion, nextPackage.version);

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" className={plusJakarta.variable} suppressHydrationWarning>
      {REACT_STREAMING_PATCH ? (
        <head>
          <script nonce={nonce} dangerouslySetInnerHTML={{ __html: REACT_STREAMING_PATCH }} />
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

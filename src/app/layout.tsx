import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { version as reactVersion } from "react";
import nextPackage from "next/package.json";
import "./globals.css";
import { AppProviders } from "@/context/AppProviders";
import { Toast } from "@/components/ui/Toast";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { ModalHost } from "@/components/layout/ModalHost";
import { reactStreamingPatchScript } from "@/lib/reactStreamingPatch";
import { brand, brandCssVars } from "@/brands";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: brand.copy.titleTagline ? `${brand.name} · ${brand.copy.titleTagline}` : brand.name,
    template: `%s · ${brand.name}`,
  },
  description: brand.copy.metaDescription || undefined,
  icons: {
    icon: [
      { url: brand.icons.favicon, sizes: "any" },
      { url: brand.icons.png16, sizes: "16x16", type: "image/png" },
      { url: brand.icons.png32, sizes: "32x32", type: "image/png" },
      { url: brand.icons.png48, sizes: "48x48", type: "image/png" },
    ],
    apple: [{ url: brand.icons.apple, sizes: "180x180", type: "image/png" }],
  },
  manifest: brand.icons.manifest,
};

export const viewport: Viewport = {
  themeColor: brand.colors.themeColor,
};

const BRAND_CSS_VARS = brandCssVars();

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
      {REACT_STREAMING_PATCH || BRAND_CSS_VARS ? (
        <head>
          {REACT_STREAMING_PATCH ? (
            <script dangerouslySetInnerHTML={{ __html: REACT_STREAMING_PATCH }} />
          ) : null}
          {BRAND_CSS_VARS ? <style>{`:root{${BRAND_CSS_VARS}}`}</style> : null}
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

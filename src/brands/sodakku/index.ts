import type { Brand } from "../types";

const PRIMARY = "#F3E008";
/** The blue of the SODAKKU wordmark in the logo. */
const ACCENT_TEXT = "#0D4D96";
/** White on the yellow primary is unreadable (1.36:1); this is 12.8:1. */
const ON_PRIMARY = "#1A1A1A";

/**
 * Only the name, logo, primary colour and support phone/email were supplied.
 * Shades are derived from the primary until design confirms them; legal,
 * WhatsApp and store details are left empty rather than invented.
 */
const brand: Brand = {
  key: "sodakku",
  name: "Sodakku",
  wordmark: "SODAKKU",
  logo: "/brands/sodakku/logo.png",
  icons: {
    favicon: "/brands/sodakku/favicon.ico",
    png16: "/brands/sodakku/favicon-16x16.png",
    png32: "/brands/sodakku/favicon-32x32.png",
    png48: "/brands/sodakku/favicon-48x48.png",
    apple: "/brands/sodakku/apple-touch-icon.png",
    manifest: "/brands/sodakku/site.webmanifest",
  },
  colors: {
    accent: PRIMARY,
    accentDark: ACCENT_TEXT,
    accentTint: "#fdfada",
    accentLine: "#faf39c",
    accentInk: ACCENT_TEXT,
    accentHover: "#c2b306",
    onAccent: ON_PRIMARY,
    shadowRgb: "194 179 6",
    scrimRgb: ["243 224 8", "230 212 7", "214 197 6"],
    themeColor: PRIMARY,
    invoiceAccent: ACCENT_TEXT,
  },
  copy: {
    titleTagline: "",
    metaDescription: "",
    heroLine: "",
    heroSubline: "",
    loginSubtitle: "Log in to continue.",
    footerShort: "",
    footerLong: "",
    cleanFoodPromise: false,
  },
  invoiceSeller: null,
  support: {
    phone: "+919498050649",
    email: "admin@sodakku.com",
    whatsapp: "",
    workingHours: "",
    responseTime: "",
    liveChatEnabled: false,
  },
  playStoreUrl: "",
  appStoreUrl: "",
  policyFallbacks: null,
};

export default brand;

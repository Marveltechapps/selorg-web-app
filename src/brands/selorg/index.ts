import type { Brand } from "../types";
import { SELORG_POLICIES } from "./policies";

const brand: Brand = {
  key: "selorg",
  name: "Selorg",
  wordmark: "SELORG",
  logo: "/selorg-logo.png",
  icons: {
    favicon: "/favicon.ico",
    png16: "/favicon-16x16.png",
    png32: "/favicon-32x32.png",
    png48: "/favicon-48x48.png",
    apple: "/apple-touch-icon.png",
    manifest: "/site.webmanifest",
  },
  colors: {
    accent: "#5e8c3a",
    accentDark: "#446a20",
    accentTint: "#eef4e6",
    accentLine: "#dbe6cb",
    accentInk: "#5E8C3A",
    accentHover: "#446a20",
    onAccent: "#ffffff",
    shadowRgb: "68 106 32",
    scrimRgb: ["94 140 58", "68 106 32", "40 64 18"],
    themeColor: "#034703",
    invoiceAccent: "#244820",
  },
  copy: {
    titleTagline: "Organic groceries delivered in minutes",
    metaDescription:
      "Certified organic fruits, vegetables, dairy, and pantry staples delivered fresh to your door in minutes.",
    heroLine: "Avoid poison on your plate.",
    heroSubline: "Eat Clean. Live Long. Save the Next Generation.",
    loginSubtitle: "Log in to continue to fresh & organic.",
    footerShort: "Farm-fresh organic groceries, delivered fast.",
    footerLong:
      "Farm-fresh, 100% organic groceries delivered to your door in minutes. Sourced responsibly, priced honestly.",
    cleanFoodPromise: true,
  },
  invoiceSeller: {
    legalName: "SELORG TECHNOLOGIES PRIVATE LIMITED",
    addressLines: [
      "No. 24, 2nd Floor, Velachery Main Road, Chennai, Tamil",
      "Nadu – 600042",
    ],
    gstin: "33AABCS1234A1Z5",
    contact: "+91 90000 12345 • support@selorg.com",
    tagline: "Fresh groceries. Delivered simply.",
  },
  support: {
    phone: "+919444183378",
    email: "support@selorg.com",
    whatsapp: "+919444183378",
    workingHours: "Mon–Sat, 9:00 AM – 8:00 PM IST",
    responseTime: "Typically within 2–4 hours on business days",
    liveChatEnabled: true,
  },
  playStoreUrl: "https://play.google.com/store/apps/details?id=com.selorg.com",
  appStoreUrl: "https://apps.apple.com/in/search?term=Selorg",
  policyFallbacks: SELORG_POLICIES,
};

export default brand;

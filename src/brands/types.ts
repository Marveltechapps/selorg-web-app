/**
 * Every brand is complete; nothing is inherited from another brand.
 * Only the brand selected by BRAND at build time is bundled (see next.config.ts).
 */

export interface BrandColors {
  /** Fills: buttons, active chips, badges, toggles. */
  accent: string;
  /** Text and icons in the brand colour on white or on accentTint. */
  accentDark: string;
  /** Pale brand surface behind accentDark text. */
  accentTint: string;
  /** Borders on accentTint surfaces. */
  accentLine: string;
  /** Text in the plain accent colour on white (links on hover, small labels). */
  accentInk: string;
  /** Darker accent fill for hover and gradient ends. */
  accentHover: string;
  /** Text and icons placed on an accent fill. */
  onAccent: string;
  /** "R G B" of the coloured shadow under accent buttons. */
  shadowRgb: string;
  /** "R G B" stops of the scrim over hero photos (light to dark). */
  scrimRgb: [string, string, string];
  /** Browser chrome and installed-app colour. */
  themeColor: string;
  /** Headings and totals inside the printable invoice. */
  invoiceAccent: string;
}

export interface BrandIcons {
  favicon: string;
  png16: string;
  png32: string;
  png48: string;
  apple: string;
  manifest: string;
}

export interface InvoiceSeller {
  legalName: string;
  addressLines: string[];
  gstin: string;
  contact: string;
  tagline: string;
}

export interface SupportContactDefaults {
  phone: string;
  email: string;
  whatsapp: string;
  workingHours: string;
  responseTime: string;
  liveChatEnabled: boolean;
}

export interface BrandCopy {
  /** Text after the name in the default page title; empty for the name alone. */
  titleTagline: string;
  metaDescription: string;
  /** Hero line and sub-line on the auth panel; empty to hide. */
  heroLine: string;
  heroSubline: string;
  loginSubtitle: string;
  /** Footer blurbs (compact mobile and full desktop); empty to hide. */
  footerShort: string;
  footerLong: string;
  /** Brand-wide clean-food / organic claims (not product-level master-sheet flags). */
  cleanFoodPromise: boolean;
}

export interface PolicyFallback {
  title: string;
  updated: string;
  body: string;
}

export interface Brand {
  key: string;
  name: string;
  /** Upper-case wordmark used in marketing lines and the invoice. */
  wordmark: string;
  logo: string;
  icons: BrandIcons;
  colors: BrandColors;
  copy: BrandCopy;
  /** null until the brand's legal entity is supplied. */
  invoiceSeller: InvoiceSeller | null;
  /** Shown until the backend's appConfig.support arrives; empty strings hide the channel. */
  support: SupportContactDefaults;
  playStoreUrl: string;
  appStoreUrl: string;
  /** Local policy bodies used when the API has none; null shows "not published". */
  policyFallbacks: Record<string, PolicyFallback> | null;
}

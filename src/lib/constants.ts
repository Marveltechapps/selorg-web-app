import type {
  BankOffer,
  DeliverySlotOption,
  DialCodeOption,
  TrustBadge,
} from "@/types";

/**
 * Fallback checkout pricing — matches selorg-service's own hardcoded defaults
 * (`deliveryPricing.service.ts`) for when `AppConfigContext` hasn't loaded yet
 * (or a request is running as a guest against the local mock path). Once the
 * real `/customer/bootstrap` config loads, its `appConfig.checkout` values
 * (already pre-resolved server-side) take over — see `AppConfigContext`.
 */
export const FREE_DELIVERY_THRESHOLD = 499;
export const DELIVERY_FEE = 40;
export const HANDLING_FEE = 5;

/** Any 4+ digit code succeeds for login/signup OTP verification (matches source behavior). */
/** Fixed demo code required for the profile phone-change re-verification flow. */
export const PHONE_CHANGE_OTP_CODE = "1234";
/** Fixed demo code required for payment and wallet top-up OTP confirmation. */
export const PAYMENT_OTP_CODE = "123456";

export const PAYMENT_TIMINGS = {
  submitToOtpMs: 1600,
  otpToPlacedMs: 1500,
} as const;

export const TOPUP_TIMINGS = {
  submitToOtpMs: 1400,
  otpToCreditMs: 1300,
} as const;

export const TOAST_DURATION_MS = 1800;
export const LOADING_SIMULATION_MS = 480;
export const BANNER_ROTATE_MS = 4500;
export const TRACK_TICK_MS = 1000;
export const TRACK_PROGRESS_STEP = 0.006;
export const TRACK_PROGRESS_CAP = 0.995;

export const WALLET_MIN_TOPUP = 50;
export const WALLET_MAX_TOPUP = 20000;
export const WALLET_PRESETS = [200, 500, 1000, 2000] as const;

export const ORDER_STATUS_STEPS = [
  "Placed",
  "Confirmed",
  "Packed",
  "Out for delivery",
  "Delivered",
] as const;

export const DELIVERY_SLOTS: DeliverySlotOption[] = [
  { id: "now", title: "Express", sub: "In 12 minutes" },
  { id: "slot1", title: "Today, 6–8 PM", sub: "Scheduled" },
  { id: "slot2", title: "Tomorrow, 8–10 AM", sub: "Scheduled" },
];

export const DIAL_CODES: DialCodeOption[] = [
  { iso: "IN", c: "India", d: "+91", flag: "🇮🇳" },
  { iso: "AE", c: "UAE", d: "+971", flag: "🇦🇪" },
  { iso: "SG", c: "Singapore", d: "+65", flag: "🇸🇬" },
  { iso: "GB", c: "United Kingdom", d: "+44", flag: "🇬🇧" },
  { iso: "US", c: "United States", d: "+1", flag: "🇺🇸" },
  { iso: "AU", c: "Australia", d: "+61", flag: "🇦🇺" },
  { iso: "MY", c: "Malaysia", d: "+60", flag: "🇲🇾" },
  { iso: "QA", c: "Qatar", d: "+974", flag: "🇶🇦" },
  { iso: "SA", c: "Saudi Arabia", d: "+966", flag: "🇸🇦" },
];

export const BANK_LIST = [
  "HDFC Bank",
  "ICICI Bank",
  "State Bank of India",
  "Axis Bank",
  "Kotak Mahindra",
  "Punjab National Bank",
];

export const UPI_APPS = ["Google Pay", "PhonePe", "Paytm", "BHIM"];

export const BANK_OFFERS: BankOffer[] = [
  {
    title: "10% instant discount",
    sub: "HDFC Bank Credit Cards · up to ₹150",
    tag: "BANK",
  },
  {
    title: "Flat ₹75 cashback",
    sub: "Paying via UPI on orders above ₹499",
    tag: "UPI",
  },
  {
    title: "5% cashback to wallet",
    sub: "Selorg Wallet · on every order",
    tag: "WALLET",
  },
];

// Removed: OFFER_FAQ (now `GET /faq?category=Offers`), POPULAR_SEARCHES
// (`GET /products/search/trending`), PDP_INFO_ROWS (`GET /products/:id`), and
// RIDER_PROFILE (a fabricated delivery partner).

export const SORT_OPTIONS = [
  { id: "popular", label: "Popularity" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
  { id: "rating", label: "Customer Rating" },
  { id: "discount", label: "Discount" },
] as const;

export type SortOptionId = (typeof SORT_OPTIONS)[number]["id"];

/** Storefront trust badges. Presentational copy with no backend equivalent —
 *  selorg-service exposes no endpoint for these. */
export const TRUST: TrustBadge[] = [
  { emoji: "🌱", title: "Farm Fresh", sub: "Sourced daily" },
  { emoji: "✅", title: "100% Organic", sub: "Certified produce" },
  { emoji: "⚡", title: "Fast Delivery", sub: "In minutes" },
  { emoji: "↩️", title: "Easy Returns", sub: "No questions asked" },
  { emoji: "🔒", title: "Secure Payments", sub: "Safe & protected" },
  { emoji: "💬", title: "24/7 Support", sub: "Always here" },
];

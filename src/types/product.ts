export interface ProductVariant {
  label: string;
  price: number;
  mrp: number;
  /** selorg-service's real variant identifier (cart/order APIs need this, not the array index) — undefined on the static demo catalog. */
  variantId?: string;
}

export interface Product {
  id: string;
  name: string;
  cat: string;
  sub: string;
  unit: string;
  price: number;
  mrp: number;
  /** selorg-service has no rating/review system — undefined for real API data, only present on the static demo catalog. */
  rating?: number;
  /** selorg-service has no sales-count field — undefined for real API data, only present on the static demo catalog. */
  sold?: number;
  bg: string;
  brand: string;
  stock: boolean;
  best: boolean;
  only: number;
  /** selorg-service has no "organic" flag — undefined for real API data, only present on the static demo catalog. */
  organic?: boolean;
  discount: number;
  photo: string;
  variants: ProductVariant[];
  /** Long-form copy from `GET /products/:id` (`description.*`). Absent on list/card
   *  responses, which don't carry these fields. */
  about?: string;
  healthBenefits?: string;
  nutrition?: string;
  origin?: string;
  /** e.g. "10-min delivery" — `deliveryInfo` on the detail response. */
  deliveryInfo?: string;
  /** e.g. "7 days" — built from the detail response's `shelfLife` object. */
  shelfLife?: string;
}

export interface Category {
  id: string;
  name: string;
  photoId: number;
  bg: string;
  subs: string[];
  photo: string;
  /** selorg-service's human-readable route segment (`/categories/:slug/products`) — falls
   *  back to `id` on the static demo catalog, where ids already read like slugs. */
  slug?: string;
}

export interface PromoTile {
  emoji: string;
  title: string;
  sub: string;
  bg: string;
}

export interface TrustBadge {
  emoji: string;
  title: string;
  sub: string;
}

export interface Coupon {
  code: string;
  desc: string;
  cond: string;
  pct?: number;
  max?: number;
  flat?: number;
  min: number;
}

export interface Banner {
  title: string;
  big: string;
  sub: string;
  bg: string;
  cat: string;
}

export interface AppliedCoupon {
  code: string;
  amount: number;
}

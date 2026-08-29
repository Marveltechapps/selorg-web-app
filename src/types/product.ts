export interface ProductVariant {
  label: string;
  price: number;
  mrp: number;
}

export interface Product {
  id: string;
  name: string;
  cat: string;
  sub: string;
  unit: string;
  price: number;
  mrp: number;
  rating: number;
  sold: number;
  bg: string;
  brand: string;
  stock: boolean;
  best: boolean;
  only: number;
  organic: boolean;
  discount: number;
  photo: string;
  variants: ProductVariant[];
}

export interface Category {
  id: string;
  name: string;
  photoId: number;
  bg: string;
  subs: string[];
  photo: string;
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

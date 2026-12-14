import type {
  AppliedCoupon,
  CartLine,
  CartMap,
  CartTotals,
  CartVariantMap,
  Product,
} from "@/types";
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, HANDLING_FEE } from "./constants";
import { roundInr } from "./money";

export function variantOf(product: Product, variantIndex?: number) {
  return product.variants[variantIndex ?? 0] ?? product.variants[0]!;
}

/** One cart row per product + variant. A bare product id still means the first variant. */
export function cartLineKey(productId: string, variantId?: string): string {
  const vid = (variantId || productId).trim() || productId;
  return `${productId}::${vid}`;
}

export function parseCartLineKey(key: string): { productId: string; variantId: string } {
  const split = key.indexOf("::");
  if (split === -1) return { productId: key, variantId: key };
  const productId = key.slice(0, split);
  const variantId = key.slice(split + 2) || productId;
  return { productId, variantId };
}

/** Every cart key that stores this pack, including `styleId::skuId` and `skuId::skuId`. */
export function cartKeysForVariant(cart: CartMap, productId: string, variantId?: string): string[] {
  const vid = (variantId || productId).trim() || productId;
  const keys: string[] = [];
  for (const key of Object.keys(cart)) {
    if ((cart[key] ?? 0) <= 0) continue;
    const parsed = parseCartLineKey(key);
    if (parsed.variantId === vid || (parsed.productId === vid && parsed.variantId === parsed.productId)) {
      keys.push(key);
    }
  }
  return keys;
}

export function qtyForVariant(cart: CartMap, productId: string, variantId?: string): number {
  const keys = cartKeysForVariant(cart, productId, variantId);
  if (keys.length === 0) return 0;
  // Alias keys are the same pack written two ways, not two quantities to add.
  return Math.max(...keys.map((key) => cart[key] ?? 0));
}

export function getCartLines(
  cart: CartMap,
  cartVariant: CartVariantMap,
  products: Product[],
): CartLine[] {
  const grouped = new Map<string, CartLine>();
  for (const [key, qty] of Object.entries(cart)) {
    if (qty <= 0) continue;
    const parsed = parseCartLineKey(key);
    const product =
      products.find((p) => p.id === parsed.productId) ??
      products.find((p) => p.variants.some((v) => (v.variantId || p.id) === parsed.variantId));
    if (!product) continue;
    const byId = product.variants.findIndex((v) => v.variantId && v.variantId === parsed.variantId);
    const variantIndex = byId >= 0 ? byId : (cartVariant[key] ?? cartVariant[product.id] ?? 0);
    const variant = variantOf(product, variantIndex);
    const groupId = `${product.id}::${variant.variantId || parsed.variantId || String(variantIndex)}`;
    const prev = grouped.get(groupId);
    // The same pack can be stored under the style id and the SKU id. Keep one row.
    if (prev && prev.qty >= qty) continue;
    grouped.set(groupId, {
      product,
      variant,
      variantIndex,
      qty,
      lineTotal: roundInr(variant.price * qty),
      lineMrpTotal: roundInr(variant.mrp * qty),
    });
  }
  return [...grouped.values()];
}

/** Pricing knobs — override with live values from AppConfigContext (real
 *  selorg-service checkout config) once it has loaded; defaults match the
 *  backend's own hardcoded fallback so the cart page matches what order-create
 *  will actually charge even before the config request resolves. */
export interface PricingConfig {
  freeDeliveryThreshold: number;
  deliveryFee: number;
  handlingFee: number;
  platformFee?: number;
}

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
  deliveryFee: DELIVERY_FEE,
  handlingFee: HANDLING_FEE,
};

export function calculateTotals(
  lines: CartLine[],
  couponApplied: AppliedCoupon | null,
  walletUseAtCheckout: boolean,
  walletBalance: number,
  pricing: PricingConfig = DEFAULT_PRICING_CONFIG,
  deliveryTip = 0,
): CartTotals {
  const { freeDeliveryThreshold, deliveryFee, handlingFee } = pricing;
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const sub = roundInr(lines.reduce((s, l) => s + l.lineTotal, 0));
  const mrpSum = roundInr(lines.reduce((s, l) => s + l.lineMrpTotal, 0));
  const discount = roundInr(mrpSum - sub);

  // Coupon reduces the selling price only, and never below zero. The MRP gap
  // is already included in `sub`, so it is not subtracted a second time.
  // Cashback is credited after delivery, so it does not change the amount due.
  const couponAmt = roundInr(
    couponApplied && !couponApplied.isCashback ? Math.min(Math.max(0, couponApplied.amount), sub) : 0,
  );

  const delivery = sub === 0 || sub >= freeDeliveryThreshold ? 0 : roundInr(deliveryFee);
  const handling = sub > 0 ? roundInr(handlingFee) : 0;
  const platform = sub > 0 ? roundInr(Math.max(0, pricing.platformFee ?? 0)) : 0;
  const tip = sub > 0 ? roundInr(Math.min(500, Math.max(0, deliveryTip))) : 0;

  const payable = roundInr(Math.max(0, sub - couponAmt + delivery + handling + platform + tip));
  const walletUsed = roundInr(
    walletUseAtCheckout && sub > 0 ? Math.min(Math.max(0, walletBalance), payable) : 0,
  );
  const grand = roundInr(Math.max(0, payable - walletUsed));

  const belowFree = sub > 0 && sub < freeDeliveryThreshold;

  return {
    count,
    sub,
    mrpSum,
    discount,
    couponAmt,
    delivery,
    handling,
    platform,
    payable,
    walletUsed,
    grand,
    savings: discount + couponAmt,
    hasCoupon: couponAmt > 0,
    isCashback: Boolean(couponApplied?.isCashback),
    usesWallet: walletUsed > 0,
    hasSavings: discount + couponAmt > 0,
    belowFree,
    amtToFree: roundInr(Math.max(0, freeDeliveryThreshold - sub)),
    freeDeliveryThreshold,
    deliveryTip: tip,
  };
}

/**
 * Replace the delivery charge and recompute payable, wallet, and grand.
 * Zeroing `delivery` on an already-built total (free-delivery flag) must not
 * leave the old fee inside the amount due.
 */
export function reconcileDelivery(
  totals: CartTotals,
  delivery: number,
  walletUseAtCheckout: boolean,
  walletBalance: number,
): CartTotals {
  const nextDelivery = roundInr(Math.max(0, delivery));
  const tip = roundInr(Math.max(0, totals.deliveryTip || 0));
  const platform = roundInr(Math.max(0, totals.platform || 0));
  const payable = roundInr(Math.max(0, totals.sub - totals.couponAmt + nextDelivery + totals.handling + platform + tip));
  const walletUsed = roundInr(
    walletUseAtCheckout && totals.sub > 0 ? Math.min(Math.max(0, walletBalance), payable) : 0,
  );
  const grand = roundInr(Math.max(0, payable - walletUsed));
  const belowFree = totals.sub > 0 && nextDelivery > 0 && totals.sub < totals.freeDeliveryThreshold;

  return {
    ...totals,
    delivery: nextDelivery,
    payable,
    walletUsed,
    grand,
    usesWallet: walletUsed > 0,
    belowFree,
    amtToFree: belowFree ? roundInr(Math.max(0, totals.freeDeliveryThreshold - totals.sub)) : 0,
  };
}

import type {
  AppliedCoupon,
  CartLine,
  CartMap,
  CartTotals,
  CartVariantMap,
  Product,
} from "@/types";
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, HANDLING_FEE } from "./constants";

export function variantOf(product: Product, variantIndex?: number) {
  return product.variants[variantIndex ?? 0] ?? product.variants[0]!;
}

export function getCartLines(
  cart: CartMap,
  cartVariant: CartVariantMap,
  products: Product[],
): CartLine[] {
  const lines: CartLine[] = [];
  for (const [productId, qty] of Object.entries(cart)) {
    if (qty <= 0) continue;
    const product = products.find((p) => p.id === productId);
    if (!product) continue;
    const variantIndex = cartVariant[productId] ?? 0;
    const variant = variantOf(product, variantIndex);
    lines.push({
      product,
      variant,
      variantIndex,
      qty,
      lineTotal: variant.price * qty,
      lineMrpTotal: variant.mrp * qty,
    });
  }
  return lines;
}

export function calculateTotals(
  lines: CartLine[],
  couponApplied: AppliedCoupon | null,
  walletUseAtCheckout: boolean,
  walletBalance: number,
): CartTotals {
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const sub = lines.reduce((s, l) => s + l.lineTotal, 0);
  const mrpSum = lines.reduce((s, l) => s + l.lineMrpTotal, 0);
  const discount = mrpSum - sub;

  const couponAmt = couponApplied ? Math.min(couponApplied.amount, sub) : 0;

  const delivery = sub === 0 || sub >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const handling = sub > 0 ? HANDLING_FEE : 0;

  const payable = Math.max(0, sub - couponAmt + delivery + handling);
  const walletUsed =
    walletUseAtCheckout && sub > 0 ? Math.min(walletBalance, payable) : 0;
  const grand = Math.max(0, payable - walletUsed);

  const belowFree = sub > 0 && sub < FREE_DELIVERY_THRESHOLD;

  return {
    count,
    sub,
    mrpSum,
    discount,
    couponAmt,
    delivery,
    handling,
    payable,
    walletUsed,
    grand,
    savings: discount + couponAmt,
    hasCoupon: couponAmt > 0,
    usesWallet: walletUsed > 0,
    hasSavings: discount + couponAmt > 0,
    belowFree,
    amtToFree: Math.max(0, FREE_DELIVERY_THRESHOLD - sub),
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
  };
}

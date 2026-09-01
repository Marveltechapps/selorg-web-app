"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { calculateTotals, getCartLines } from "@/lib/cart";
import { evaluateCoupon } from "@/lib/coupons";
import { PRODUCTS } from "@/lib/data/catalog";
import type { AppliedCoupon, CartLine, CartMap, CartTotals, CartVariantMap, Product } from "@/types";
import { useUI } from "./UIContext";
import { useWallet } from "./WalletContext";

interface CartContextValue {
  cart: CartMap;
  cartVariant: CartVariantMap;
  saved: string[];
  lines: CartLine[];
  savedLines: CartLine[];
  totals: CartTotals;
  coupon: string;
  couponApplied: AppliedCoupon | null;
  addToCart: (productId: string, variantIndex?: number, product?: Product) => void;
  increment: (productId: string) => void;
  decrement: (productId: string) => void;
  removeItem: (productId: string) => void;
  saveForLater: (productId: string) => void;
  moveToCart: (productId: string) => void;
  setCoupon: (code: string) => void;
  applyCoupon: (codeOverride?: string) => void;
  removeCoupon: () => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { showToast } = useUI();
  const { wallet } = useWallet();
  const [cart, setCart] = useState<CartMap>({});
  const [cartVariant, setCartVariant] = useState<CartVariantMap>({});
  const [saved, setSaved] = useState<string[]>([]);
  const [coupon, setCoupon] = useState("");
  const [couponApplied, setCouponApplied] = useState<AppliedCoupon | null>(null);
  // Cache for API-fetched products so cart lines can be resolved without the static catalog.
  const [productCache, setProductCache] = useState<Record<string, Product>>({});

  const addCore = useCallback(
    (productId: string, delta: number, variantIndex?: number) => {
      setCart((prev) => {
        const next = (prev[productId] ?? 0) + delta;
        const updated = { ...prev };
        if (next <= 0) {
          delete updated[productId];
        } else {
          updated[productId] = next;
        }
        return updated;
      });
      if (variantIndex !== undefined) {
        setCartVariant((prev) => ({ ...prev, [productId]: variantIndex }));
      }
      if (delta > 0) showToast("Added to cart");
    },
    [showToast],
  );

  const addToCart = useCallback(
    (productId: string, variantIndex?: number, product?: Product) => {
      if (product) {
        setProductCache((prev) => ({ ...prev, [productId]: product }));
      }
      addCore(productId, 1, variantIndex);
    },
    [addCore],
  );
  const increment = useCallback((productId: string) => addCore(productId, 1), [addCore]);
  const decrement = useCallback((productId: string) => addCore(productId, -1), [addCore]);

  const removeItem = useCallback(
    (productId: string) => {
      setCart((prev) => {
        const updated = { ...prev };
        delete updated[productId];
        return updated;
      });
      showToast("Removed from cart");
    },
    [showToast],
  );

  const saveForLater = useCallback(
    (productId: string) => {
      setCart((prev) => {
        const updated = { ...prev };
        delete updated[productId];
        return updated;
      });
      setSaved((prev) => (prev.includes(productId) ? prev : [...prev, productId]));
      showToast("Saved for later");
    },
    [showToast],
  );

  const moveToCart = useCallback(
    (productId: string) => {
      setSaved((prev) => prev.filter((id) => id !== productId));
      addCore(productId, 1);
    },
    [addCore],
  );

  const applyCoupon = useCallback(
    (codeOverride?: string) => {
      const code = codeOverride ?? coupon;
      const currentLines = getCartLines(cart, cartVariant, allProducts);
      const sub = currentLines.reduce((s, l) => s + l.lineTotal, 0);
      const result = evaluateCoupon(code, sub);
      if (result.ok) {
        setCouponApplied(result.applied);
        setCoupon(result.applied.code);
      } else if (!result.keepExisting) {
        setCouponApplied(null);
      }
      showToast(result.ok ? result.message : result.message);
    },
    [cart, cartVariant, coupon, showToast, allProducts],
  );

  const removeCoupon = useCallback(() => {
    setCouponApplied(null);
    setCoupon("");
  }, []);

  const clearCart = useCallback(() => {
    setCart({});
    setCartVariant({});
    setCouponApplied(null);
    setCoupon("");
  }, []);

  // Merge API-fetched products with the static catalog (API products take precedence).
  const allProducts = useMemo(() => {
    const cached = Object.values(productCache);
    const cachedIds = new Set(cached.map((p) => p.id));
    return [...cached, ...PRODUCTS.filter((p) => !cachedIds.has(p.id))];
  }, [productCache]);

  const lines = useMemo(
    () => getCartLines(cart, cartVariant, allProducts),
    [cart, cartVariant, allProducts],
  );

  const savedLines = useMemo(() => {
    const savedMap: CartMap = Object.fromEntries(saved.map((id) => [id, 1]));
    return getCartLines(savedMap, {}, allProducts);
  }, [saved, allProducts]);

  const totals = useMemo(
    () => calculateTotals(lines, couponApplied, wallet.useAtCheckout, wallet.balance),
    [couponApplied, lines, wallet.balance, wallet.useAtCheckout],
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        cartVariant,
        saved,
        lines,
        savedLines,
        totals,
        coupon,
        couponApplied,
        addToCart,
        increment,
        decrement,
        removeItem,
        saveForLater,
        moveToCart,
        setCoupon,
        applyCoupon,
        removeCoupon,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}

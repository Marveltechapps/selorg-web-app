"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { calculateTotals, cartKeysForVariant, cartLineKey, getCartLines, qtyForVariant, variantOf } from "@/lib/cart";
import { mapApiCartToLocalState } from "@/lib/cartApiMapper";
import { getCartMergeKey } from "@/lib/cartMerge";
import { cartService } from "@/services/cartService";
import { couponService, couponErrorMessage } from "@/services/couponService";
import { ApiError } from "@/services/api";
import { getToken, onAuthChange } from "@/services/session";
import type { AppliedCoupon, CartLine, CartMap, CartTotals, CartVariantMap, Product } from "@/types";

const SAVED_STORAGE_KEY = "selorg_saved_for_later";

function readSavedProducts(): Product[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Product[]) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p) => p && typeof p.id === "string" && p.id.length > 0);
  } catch {
    return [];
  }
}
import { useAuth } from "./AuthContext";
import { useUI } from "./UIContext";
import { useWallet } from "./WalletContext";
import { useAppConfig } from "./AppConfigContext";

interface CartContextValue {
  cart: CartMap;
  cartVariant: CartVariantMap;
  saved: string[];
  lines: CartLine[];
  savedLines: CartLine[];
  totals: CartTotals;
  coupon: string;
  couponApplied: AppliedCoupon | null;
  cartLoading: boolean;
  addToCart: (productId: string, variantIndex?: number, product?: Product) => void;
  increment: (productId: string, variantIndex?: number) => void;
  decrement: (productId: string, variantIndex?: number) => void;
  removeItem: (productId: string, variantIndex?: number) => void;
  saveForLater: (productId: string, variantIndex?: number) => void;
  moveToCart: (productId: string) => void;
  setCoupon: (code: string) => void;
  applyCoupon: (codeOverride?: string) => void;
  removeCoupon: () => void;
  clearCart: () => Promise<void>;
  /** Re-fetch the server cart (e.g. after reorder). */
  refreshFromServer: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

function shallowQtyMapEqual(a: Record<string, number>, b: Record<string, number>): boolean {
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

function productCacheRefsEqual(
  a: Record<string, Product>,
  b: Record<string, Product>,
): boolean {
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { showToast } = useUI();
  const { wallet } = useWallet();
  const { pricing } = useAppConfig();
  const { authReady, auth } = useAuth();
  const [cart, setCart] = useState<CartMap>({});
  const [cartVariant, setCartVariant] = useState<CartVariantMap>({});
  const [saved, setSaved] = useState<string[]>([]);
  const [savedReady, setSavedReady] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [couponApplied, setCouponApplied] = useState<AppliedCoupon | null>(null);
  const [cartLoading, setCartLoading] = useState(false);
  const [productCache, setProductCache] = useState<Record<string, Product>>({});
  const syncing = useRef(false);
  /** Token we already hydrated for — prevents GET /cart on every auth/callback churn. */
  const hydratedTokenRef = useRef<string | null>(null);
  const hydrateGenRef = useRef(0);
  const mergeAndHydrateRef = useRef<() => Promise<void>>(async () => {});

  // Only products we actually received from the API: every `addToCart` caller
  // passes the product it rendered, and `mapApiCartToLocalState` synthesizes a
  // product from the server cart line for anything else.
  const allProducts = useMemo(() => Object.values(productCache), [productCache]);

  const cartSnapshot = useRef({ cart, cartVariant, allProducts });

  useEffect(() => {
    cartSnapshot.current = { cart, cartVariant, allProducts };
  }, [cart, cartVariant, allProducts]);

  // Saved-for-later used to live only in React state and vanished on reload.
  useEffect(() => {
    const products = readSavedProducts();
    if (products.length > 0) {
      setSaved(products.map((p) => p.id));
      setProductCache((prev) => {
        const next = { ...prev };
        for (const product of products) {
          if (!next[product.id]) next[product.id] = product;
        }
        return next;
      });
    }
    setSavedReady(true);
  }, []);

  useEffect(() => {
    if (!savedReady || typeof window === "undefined") return;
    const byId = new Map(cartSnapshot.current.allProducts.map((p) => [p.id, p]));
    const products = saved.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p));
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(products));
    } catch {
      /* ignore quota errors */
    }
  }, [saved, savedReady, allProducts]);

  // Stable: read catalog from snapshot so productCache growth (add-to-cart) does
  // not recreate this callback and re-trigger the login hydrate/merge effect.
  const applyServerCart = useCallback((apiCart: Awaited<ReturnType<typeof cartService.getCart>>) => {
    const prevCart = cartSnapshot.current.cart;
    const prevVariant = cartSnapshot.current.cartVariant;
    const prevCache = Object.fromEntries(
      cartSnapshot.current.allProducts.map((p) => [p.id, p] as const),
    );
    const mapped = mapApiCartToLocalState(apiCart, cartSnapshot.current.allProducts);
    const nextCache: Record<string, Product> = { ...prevCache, ...mapped.productCache };

    const cartSame = shallowQtyMapEqual(prevCart, mapped.cart);
    const variantSame = shallowQtyMapEqual(prevVariant, mapped.cartVariant);
    const cacheSame = productCacheRefsEqual(prevCache, nextCache);
    if (cartSame && variantSame && cacheSame) return;

    cartSnapshot.current = {
      cart: mapped.cart,
      cartVariant: mapped.cartVariant,
      allProducts: Object.values(nextCache),
    };
    if (!cartSame) setCart(mapped.cart);
    if (!variantSame) setCartVariant(mapped.cartVariant);
    if (!cacheSame) setProductCache(nextCache);
  }, []);

  const refreshFromServer = useCallback(async () => {
    if (!getToken()) return;
    setCartLoading(true);
    try {
      const apiCart = await cartService.getCart();
      applyServerCart(apiCart);
    } catch (err) {
      console.warn("[cart] refresh failed:", err);
    } finally {
      setCartLoading(false);
    }
  }, [applyServerCart]);

  const mergeAndHydrateOnLogin = useCallback(async () => {
    const token = getToken();
    if (!token || syncing.current) return;
    // Same session already hydrated — idle pages must not keep hitting /cart.
    if (hydratedTokenRef.current === token) return;

    syncing.current = true;
    const gen = ++hydrateGenRef.current;
    setCartLoading(true);
    if (process.env.NODE_ENV === "development") {
      console.debug("[API REQUEST]\nmethod: GET|POST\nendpoint: /cart or /cart/merge\ntrigger: CartProvider.mergeAndHydrateOnLogin\ntimestamp:", new Date().toISOString());
    }
    try {
      const { cart: localCart, cartVariant: localVariant, allProducts: catalog } = cartSnapshot.current;
      // Only treat local lines as a *guest* cart before the first hydrate for this
      // token. After hydrate, local state mirrors the server — re-merging it would
      // be a no-op (idempotent mergeKey) but still churns state → Delivery APIs.
      const guestItems =
        hydratedTokenRef.current == null
          ? getCartLines(localCart, localVariant, catalog).map((l) => ({
              productId: l.product.id,
              variantId: l.variant.variantId,
              quantity: l.qty,
            }))
          : [];

      if (guestItems.length > 0) {
        const merged = await cartService.mergeCart(getCartMergeKey(), guestItems);
        if (gen !== hydrateGenRef.current) return;
        applyServerCart(merged);
      } else {
        const apiCart = await cartService.getCart();
        if (gen !== hydrateGenRef.current) return;
        applyServerCart(apiCart);
      }
      hydratedTokenRef.current = token;
    } catch (err) {
      // 401 already clears the session and redirects via api.request —
      // retrying GET /cart would only repeat the same unauthorized hop.
      if (err instanceof ApiError && err.status === 401) {
        hydratedTokenRef.current = null;
        console.warn("[cart] merge/hydrate skipped: session expired");
        return;
      }
      console.warn("[cart] merge/hydrate failed:", err);
      await refreshFromServer();
      if (getToken()) hydratedTokenRef.current = getToken();
    } finally {
      if (gen === hydrateGenRef.current) {
        syncing.current = false;
        setCartLoading(false);
      }
    }
  }, [applyServerCart, refreshFromServer]);

  mergeAndHydrateRef.current = mergeAndHydrateOnLogin;

  useEffect(() => {
    if (!authReady) return;

    // Wait until AuthContext has restored (or rejected) the persisted session
    // so a stale token does not fire merge during the first paint.
    // Deps are auth flags only — NOT the hydrate callback — so productCache /
    // cart updates never re-subscribe or re-fetch.
    const token = getToken();
    if (!auth.loggedIn || !token) {
      hydratedTokenRef.current = null;
      syncing.current = false;
    } else {
      void mergeAndHydrateRef.current();
    }

    return onAuthChange(() => {
      const next = getToken();
      if (!next) {
        hydratedTokenRef.current = null;
        syncing.current = false;
        return;
      }
      if (hydratedTokenRef.current !== next) {
        syncing.current = false;
        void mergeAndHydrateRef.current();
      }
    });
  }, [authReady, auth.loggedIn]);

  const rememberProduct = useCallback((product: Product) => {
    const prev = Object.fromEntries(cartSnapshot.current.allProducts.map((p) => [p.id, p] as const));
    const updated = { ...prev, [product.id]: product };
    cartSnapshot.current = { ...cartSnapshot.current, allProducts: Object.values(updated) };
    setProductCache(updated);
  }, []);

  const syncQuantity = useCallback(
    (productId: string, quantity: number, prevQuantity: number, variantId: string | undefined) => {
      if (!getToken()) return;
      const previousCart = cartSnapshot.current.cart;

      const run = async () => {
        try {
          if (quantity <= 0) {
            await cartService.updateByProduct(productId, 0, variantId);
          } else if (prevQuantity <= 0) {
            await cartService.addItem(productId, quantity, variantId);
          } else {
            await cartService.updateByProduct(productId, quantity, variantId);
          }
        } catch (err) {
          cartSnapshot.current = { ...cartSnapshot.current, cart: previousCart };
          setCart(previousCart);
          const raw = err instanceof ApiError ? err.message : "Could not update cart";
          const only = raw.match(/only\s+(\d+)/i);
          showToast(only ? `You can add only ${only[1]} of this item` : raw);
          console.warn("[cart] sync failed:", err);
        }
      };
      void run();
    },
    [showToast],
  );

  const addCore = useCallback(
    (productId: string, delta: number, variantIndex?: number) => {
      const product =
        cartSnapshot.current.allProducts.find((p) => p.id === productId) ??
        cartSnapshot.current.allProducts.find((p) =>
          p.variants.some((v) => (v.variantId || p.id) === productId),
        );
      const pageProductId = product?.id ?? productId;
      const knownKeys = cartKeysForVariant(cartSnapshot.current.cart, pageProductId, productId);
      const existingKey = knownKeys[0];
      const index =
        variantIndex ??
        (existingKey != null ? cartSnapshot.current.cartVariant[existingKey] : undefined) ??
        cartSnapshot.current.cartVariant[pageProductId] ??
        0;
      const variant = product ? variantOf(product, index) : undefined;
      const variantId = variant?.variantId || pageProductId;
      const lineKey = cartLineKey(pageProductId, variantId);
      // Quantity belongs to this pack only. A sibling pack (2 pcs vs 5 pcs) must not donate its count.
      const prevQty = qtyForVariant(cartSnapshot.current.cart, pageProductId, variantId);
      const max = product?.maxOrderLimit;

      if (delta > 0 && max != null && max > 0 && prevQty >= max) {
        showToast(`You can add only ${max} of this item`);
        return;
      }

      const nextQty = prevQty + delta;
      if (delta > 0 && max != null && max > 0 && nextQty > max) {
        showToast(`You can add only ${max} of this item`);
        return;
      }

      const updatedCart = { ...cartSnapshot.current.cart };
      for (const key of cartKeysForVariant(updatedCart, pageProductId, variantId)) {
        if (key !== lineKey) delete updatedCart[key];
      }
      if (nextQty <= 0) delete updatedCart[lineKey];
      else updatedCart[lineKey] = nextQty;
      const updatedVariant = { ...cartSnapshot.current.cartVariant, [lineKey]: index };
      cartSnapshot.current = { ...cartSnapshot.current, cart: updatedCart, cartVariant: updatedVariant };
      setCart(updatedCart);
      setCartVariant(updatedVariant);

      syncQuantity(pageProductId, Math.max(0, nextQty), prevQty, variantId);
      if (delta > 0) showToast("Added to cart");
    },
    [showToast, syncQuantity],
  );

  const addToCart = useCallback(
    (productId: string, variantIndex?: number, product?: Product) => {
      if (product) rememberProduct(product);
      addCore(productId, 1, variantIndex);
    },
    [addCore, rememberProduct],
  );
  const increment = useCallback(
    (productId: string, variantIndex?: number) => addCore(productId, 1, variantIndex),
    [addCore],
  );
  const decrement = useCallback(
    (productId: string, variantIndex?: number) => addCore(productId, -1, variantIndex),
    [addCore],
  );

  const dropVariant = useCallback(
    (productId: string, variantIndex?: number) => {
      const product =
        cartSnapshot.current.allProducts.find((p) => p.id === productId) ??
        cartSnapshot.current.allProducts.find((p) =>
          p.variants.some((v) => (v.variantId || p.id) === productId),
        );
      const pageProductId = product?.id ?? productId;
      const variantId =
        variantIndex != null && product
          ? variantOf(product, variantIndex).variantId || pageProductId
          : undefined;
      const keys =
        variantId != null
          ? cartKeysForVariant(cartSnapshot.current.cart, pageProductId, variantId)
          : Object.keys(cartSnapshot.current.cart).filter(
              (key) => key === pageProductId || key.startsWith(`${pageProductId}::`),
            );
      const lineKey = keys[0] ?? cartLineKey(pageProductId, variantId || pageProductId);
      const prevQty = keys.reduce((max, key) => Math.max(max, cartSnapshot.current.cart[key] ?? 0), 0);
      const updatedCart = { ...cartSnapshot.current.cart };
      for (const key of keys) delete updatedCart[key];
      cartSnapshot.current = { ...cartSnapshot.current, cart: updatedCart };
      setCart(updatedCart);
      const resolvedVariantId = variantId ?? (lineKey.includes("::") ? lineKey.slice(lineKey.indexOf("::") + 2) : undefined);
      syncQuantity(pageProductId, 0, prevQty, resolvedVariantId);
      return pageProductId;
    },
    [syncQuantity],
  );

  const removeItem = useCallback(
    (productId: string, variantIndex?: number) => {
      dropVariant(productId, variantIndex);
      showToast("Removed from cart");
    },
    [dropVariant, showToast],
  );

  const saveForLater = useCallback(
    (productId: string, variantIndex?: number) => {
      const pageProductId = dropVariant(productId, variantIndex);
      setSaved((prev) => (prev.includes(pageProductId) ? prev : [...prev, pageProductId]));
      showToast("Saved for later");
    },
    [dropVariant, showToast],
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
      const code = (codeOverride ?? coupon).trim();
      if (!code) {
        showToast("Enter a coupon code");
        return;
      }
      if (!/^[A-Za-z0-9_-]{2,24}$/.test(code)) {
        showToast("Enter a valid coupon code (letters and numbers)");
        return;
      }
      const currentLines = getCartLines(cart, cartVariant, allProducts);
      const sub = currentLines.reduce((s, l) => s + l.lineTotal, 0);

      // `/coupons/validate` is a public endpoint, so guests are validated by the
      // same engine that prices the order — never against a local coupon table.
      couponService
        .validate({
          couponCode: code,
          cartValue: sub,
          cartItems: currentLines.map((l) => ({
            productId: l.product.id,
            price: l.variant.price,
            quantity: l.qty,
          })),
          // Free-delivery coupons discount the fee the order will actually charge.
          deliveryFee: sub > 0 && sub < pricing.freeDeliveryThreshold ? pricing.deliveryFee : 0,
        })
        .then((result) => {
          if (result.valid) {
            const amount = result.is_cashback ? 0 : result.discount_amount;
            setCouponApplied({ code: code.toUpperCase(), amount, isCashback: result.is_cashback });
            setCoupon(code.toUpperCase());
            showToast(
              result.is_cashback
                ? `${code.toUpperCase()} applied · cashback after delivery`
                : `${code.toUpperCase()} applied · you saved ₹${amount}`,
            );
          } else {
            if (result.error_code !== "MIN_ORDER_NOT_MET") setCouponApplied(null);
            showToast(couponErrorMessage(result, code.toUpperCase()));
          }
        })
        .catch(() => showToast("Could not validate the coupon. Please try again."));
    },
    [cart, cartVariant, coupon, showToast, allProducts, pricing.deliveryFee, pricing.freeDeliveryThreshold],
  );

  const removeCoupon = useCallback(() => {
    setCouponApplied(null);
    setCoupon("");
  }, []);

  const clearCart = useCallback(async () => {
    setCart({});
    setCartVariant({});
    setCouponApplied(null);
    setCoupon("");
    cartSnapshot.current = { ...cartSnapshot.current, cart: {}, cartVariant: {} };
    if (!getToken()) return;

    let lastErr: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) {
        await new Promise((resolve) => setTimeout(resolve, attempt === 1 ? 400 : 1200));
      }
      try {
        await cartService.clearCart();
        return;
      } catch (err) {
        lastErr = err;
      }
    }
    console.warn("[cart] clear failed:", lastErr);
    try {
      const apiCart = await cartService.getCart();
      applyServerCart(apiCart);
      if ((apiCart.items?.length ?? 0) > 0) {
        showToast("We couldn't clear your cart. It has been restored from your account.");
      }
    } catch (err) {
      console.warn("[cart] rehydrate after clear failed:", err);
      showToast("We couldn't clear your cart. Refresh the page to sync it.");
    }
  }, [applyServerCart, showToast]);

  const lines = useMemo(
    () => getCartLines(cart, cartVariant, allProducts),
    [cart, cartVariant, allProducts],
  );

  // Keep a percentage / free-delivery coupon in step with the cart. The amount
  // stored at apply time otherwise stays stale, so checkout totals disagree
  // with what POST /orders will charge.
  const appliedCouponCode = couponApplied?.code ?? null;
  useEffect(() => {
    if (!appliedCouponCode || lines.length === 0) return;
    const code = appliedCouponCode;
    let cancelled = false;
    const sub = lines.reduce((s, l) => s + l.lineTotal, 0);
    couponService
      .validate({
        couponCode: code,
        cartValue: sub,
        cartItems: lines.map((l) => ({
          productId: l.product.id,
          price: l.variant.price,
          quantity: l.qty,
        })),
        deliveryFee: sub > 0 && sub < pricing.freeDeliveryThreshold ? pricing.deliveryFee : 0,
      })
      .then((result) => {
        if (cancelled) return;
        if (!result.valid) {
          setCouponApplied((prev) => (prev?.code === code ? null : prev));
          setCoupon("");
          showToast(couponErrorMessage(result, code));
          return;
        }
        const amount = result.is_cashback ? 0 : result.discount_amount;
        setCouponApplied((prev) => {
          if (!prev || prev.code !== code) return prev;
          if (prev.amount === amount && Boolean(prev.isCashback) === result.is_cashback) return prev;
          return { code: prev.code, amount, isCashback: result.is_cashback };
        });
      })
      .catch(() => {
        /* keep the last validated amount if the network blips */
      });
    return () => {
      cancelled = true;
    };
  }, [appliedCouponCode, lines, pricing.deliveryFee, pricing.freeDeliveryThreshold, showToast]);

  const savedLines = useMemo(() => {
    const savedMap: CartMap = Object.fromEntries(saved.map((id) => [id, 1]));
    return getCartLines(savedMap, {}, allProducts);
  }, [saved, allProducts]);

  const totals = useMemo(
    () => calculateTotals(lines, couponApplied, wallet.useAtCheckout, wallet.balance, pricing),
    [couponApplied, lines, wallet.balance, wallet.useAtCheckout, pricing],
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
        cartLoading,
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
        refreshFromServer,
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

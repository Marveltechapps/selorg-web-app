import { apiDelete, apiGet, apiPost, apiPut } from "./api";
import { withStoreId } from "@/lib/servingStore";

// ── Types (aligned with selorg-service cart.service CartLineDto / CartResponse) ─

export interface ApiCartLine {
  id: string;
  productId: string;
  productName?: string;
  variantId?: string;
  variantSize?: string;
  quantity: number;
  price: number;
  originalPrice?: number;
  image?: string;
  inStock?: boolean;
  maxOrderLimit?: number | null;
}

export interface ApiCart {
  items: ApiCartLine[];
  itemTotal?: number;
  discount?: number;
  deliveryFee?: number;
  handlingCharge?: number;
  tax?: number;
  total?: number;
}

// ── Service ───────────────────────────────────────────────────────────────────

export const cartService = {
  async getCart(): Promise<ApiCart> {
    return apiGet<ApiCart>(withStoreId("/cart"));
  },

  async addItem(productId: string, quantity = 1, variantId?: string): Promise<ApiCart> {
    return apiPost<ApiCart>(withStoreId("/cart/items"), { productId, quantity, variantId });
  },

  async updateItem(itemId: string, quantity: number, productId?: string, variantId?: string): Promise<ApiCart> {
    return apiPut<ApiCart>(withStoreId(`/cart/items/${itemId}`), { quantity, productId, variantId });
  },

  async updateByProduct(productId: string, quantity: number, variantId?: string): Promise<ApiCart> {
    return apiPut<ApiCart>(withStoreId("/cart/items"), { productId, quantity, variantId });
  },

  async clearCart(): Promise<void> {
    await apiDelete(withStoreId("/cart/clear"));
  },

  /** POST /cart/merge — idempotent guest→user cart merge (requires mergeKey). */
  async mergeCart(
    mergeKey: string,
    items: Array<{ productId: string; quantity: number; variantId?: string }>,
  ): Promise<ApiCart> {
    return apiPost<ApiCart>(withStoreId("/cart/merge"), { mergeKey, items });
  },
};

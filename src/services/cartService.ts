import { apiDelete, apiGet, apiPost, apiPut } from "./api";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ApiCartItem {
  _id: string;
  productId: string;
  variantId?: string;
  quantity: number;
  price?: number;
  name?: string;
  photo?: string;
}

export interface ApiCart {
  _id?: string;
  items: ApiCartItem[];
  subtotal?: number;
  total?: number;
}

// ── Service ───────────────────────────────────────────────────────────────────

export const cartService = {
  async getCart(): Promise<ApiCart> {
    return apiGet<ApiCart>("/cart");
  },

  async addItem(productId: string, quantity = 1, variantId?: string): Promise<ApiCart> {
    return apiPost<ApiCart>("/cart/items", { productId, quantity, variantId });
  },

  async updateItem(itemId: string, quantity: number): Promise<ApiCart> {
    return apiPut<ApiCart>(`/cart/items/${itemId}`, { quantity });
  },

  async updateByProduct(productId: string, quantity: number, variantId?: string): Promise<ApiCart> {
    return apiPut<ApiCart>("/cart/items", { productId, quantity, variantId });
  },

  async removeItem(itemId: string): Promise<ApiCart> {
    return apiDelete<ApiCart>(`/cart/items/${itemId}`);
  },

  async clearCart(): Promise<void> {
    await apiDelete("/cart/clear");
  },

  async mergeCart(items: Array<{ productId: string; quantity: number; variantId?: string }>, mergeKey?: string): Promise<ApiCart> {
    return apiPost<ApiCart>("/cart/merge", { items, mergeKey });
  },
};

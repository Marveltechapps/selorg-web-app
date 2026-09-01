import { apiGet, apiPost } from "./api";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ApiOrderItem {
  productId: string;
  variantId?: string;
  quantity: number;
  name?: string;
  price?: number;
  photo?: string;
}

export interface CreateOrderInput {
  items: ApiOrderItem[];
  addressId: string;
  paymentMethodType?: "card" | "upi" | "cash" | "wallet" | "digital";
  couponCode?: string;
  deliveryTip?: number;
  deliveryNotes?: string;
  customerName?: string;
}

export interface ApiOrder {
  _id: string;
  orderNumber?: string;
  status: string;
  createdAt: string;
  updatedAt?: string;
  items: Array<{
    productId: string;
    name?: string;
    quantity: number;
    price: number;
    variantId?: string;
  }>;
  addressId?: string;
  address?: {
    label?: string;
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  subtotal?: number;
  deliveryFee?: number;
  discount?: number;
  total?: number;
  paymentMethodType?: string;
  couponCode?: string;
  eta?: string;
  tracking?: {
    statusIndex?: number;
    etaMin?: number;
  };
}

export interface ListOrdersResult {
  list?: ApiOrder[];
  orders?: ApiOrder[];
  total?: number;
  page?: number;
}

// ── Service ───────────────────────────────────────────────────────────────────

export const orderService = {
  async listOrders(params?: { page?: number; limit?: number; status?: string }): Promise<ApiOrder[]> {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.status) query.set("status", params.status);
    const qs = query.toString();
    const result = await apiGet<ListOrdersResult | ApiOrder[]>(`/orders${qs ? `?${qs}` : ""}`);
    if (Array.isArray(result)) return result;
    return result?.list ?? result?.orders ?? [];
  },

  async getActiveOrders(): Promise<ApiOrder[]> {
    const result = await apiGet<ListOrdersResult | ApiOrder[]>("/orders/active");
    if (Array.isArray(result)) return result;
    return result?.list ?? result?.orders ?? [];
  },

  async getOrderById(id: string): Promise<ApiOrder> {
    return apiGet<ApiOrder>(`/orders/${id}`);
  },

  async createOrder(input: CreateOrderInput): Promise<ApiOrder> {
    return apiPost<ApiOrder>("/orders", input);
  },

  async cancelOrder(id: string, reason?: string): Promise<void> {
    await apiPost(`/orders/${id}/cancel`, reason ? { reason } : undefined);
  },

  async reorder(id: string): Promise<void> {
    await apiPost(`/orders/${id}/reorder`);
  },

  async getTracking(id: string): Promise<{ statusIndex?: number; etaMin?: number; status?: string }> {
    return apiGet(`/orders/${id}/tracking`);
  },

  async rateOrder(id: string, rating: number, comment?: string): Promise<void> {
    await apiPost(`/orders/${id}/rate`, { rating, comment });
  },
};

import { apiGet, apiPost } from "./api";

export interface RefundItem {
  name: string;
  quantity: number;
  amount: number;
}

export interface RefundSummary {
  id: string;
  orderId: string;
  orderNumber?: string;
  date: string;
  status: string;
  statusText?: string;
  amount: number;
  currency?: string;
  reasonCode?: string;
  reasonText?: string;
  products?: RefundItem[];
}

export interface RefundDetails extends RefundSummary {
  dateTime?: string;
  totalItems?: number;
  refundAmountRequested?: number;
  refundAmountApproved?: number;
}

/** Local dummy refunds for UI when the API has none. */
export const MOCK_REFUNDS: RefundSummary[] = [
  {
    id: "mock-refund-1",
    orderId: "ord-104799",
    orderNumber: "SEL-104799",
    date: "2026-09-10T10:24:00.000Z",
    status: "pending",
    statusText: "Refund pending",
    amount: 148,
    currency: "INR",
    reasonCode: "item_damaged",
    reasonText: "Damaged on delivery",
    products: [
      { name: "Farm Fresh Tomatoes", quantity: 1, amount: 48 },
      { name: "Organic Spinach Bunch", quantity: 2, amount: 100 },
    ],
  },
  {
    id: "mock-refund-2",
    orderId: "ord-104612",
    orderNumber: "SEL-104612",
    date: "2026-09-05T16:40:00.000Z",
    status: "completed",
    statusText: "Refunded to wallet",
    amount: 299,
    currency: "INR",
    reasonCode: "wrong_item",
    reasonText: "Wrong item delivered",
    products: [{ name: "Amul Butter 100g", quantity: 1, amount: 58 }, { name: "Britannia Bread", quantity: 1, amount: 45 }, { name: "Nestle Milk 1L", quantity: 2, amount: 196 }],
  },
  {
    id: "mock-refund-3",
    orderId: "ord-104401",
    orderNumber: "SEL-104401",
    date: "2026-08-28T09:12:00.000Z",
    status: "rejected",
    statusText: "Refund declined",
    amount: 120,
    currency: "INR",
    reasonCode: "expired",
    reasonText: "Claim outside window",
    products: [{ name: "Banana Robusta (1 kg)", quantity: 1, amount: 120 }],
  },
];

export const refundService = {
  async list(page = 1, pageSize = 20): Promise<{ refunds: RefundSummary[]; pagination?: unknown }> {
    try {
      const result = await apiGet<{ refunds: RefundSummary[]; pagination?: unknown }>(
        `/refunds?page=${page}&pageSize=${pageSize}`,
      );
      if (result?.refunds?.length) return result;
    } catch {
      // fall through to mock when API is empty or unavailable
    }
    return {
      refunds: MOCK_REFUNDS,
      pagination: { page: 1, pageSize, total: MOCK_REFUNDS.length, totalPages: 1 },
    };
  },

  async getById(id: string): Promise<RefundSummary> {
    const mock = MOCK_REFUNDS.find((r) => r.id === id);
    if (mock) return mock;
    return apiGet<RefundSummary>(`/refunds/${id}`);
  },

  async getDetails(id: string): Promise<RefundDetails> {
    const mock = MOCK_REFUNDS.find((r) => r.id === id);
    if (mock) {
      return {
        ...mock,
        dateTime: new Date(mock.date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
        totalItems: mock.products?.reduce((n, p) => n + p.quantity, 0) ?? 0,
        refundAmountRequested: mock.amount,
        refundAmountApproved: mock.status === "completed" ? mock.amount : 0,
      };
    }
    return apiGet<RefundDetails>(`/refunds/${id}/details`);
  },

  async request(input: {
    orderId: string;
    reasonCode: "item_damaged" | "expired" | "late_delivery" | "wrong_item" | "customer_cancelled" | "other";
    reasonText: string;
    amount?: number;
    currency?: string;
  }): Promise<RefundSummary> {
    return apiPost<RefundSummary>("/refunds/request", input);
  },
};

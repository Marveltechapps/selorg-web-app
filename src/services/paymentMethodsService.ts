import { apiDelete, apiGet, apiPost, apiPut } from "./api";

export interface SavedPaymentMethod {
  id: string;
  type: "card" | "upi" | "wallet";
  last4?: string;
  brand?: string;
  cardholderName?: string;
  expiryMonth?: string;
  expiryYear?: string;
  upiId?: string;
  walletName?: string;
  isDefault: boolean;
}

export interface AddPaymentMethodInput {
  type?: "card" | "upi" | "wallet";
  cardNumber?: string;
  expiryMonth?: string;
  expiryYear?: string;
  cardholderName?: string;
  upiId?: string;
  walletName?: string;
}

export const paymentMethodsService = {
  async list(): Promise<SavedPaymentMethod[]> {
    return apiGet<SavedPaymentMethod[]>("/payments/methods");
  },

  async add(input: AddPaymentMethodInput): Promise<SavedPaymentMethod> {
    return apiPost<SavedPaymentMethod>("/payments/methods", input);
  },

  async update(id: string, input: Partial<AddPaymentMethodInput>): Promise<SavedPaymentMethod> {
    return apiPut<SavedPaymentMethod>(`/payments/methods/${id}`, input);
  },

  async remove(id: string): Promise<void> {
    await apiDelete(`/payments/methods/${id}`);
  },

  async setDefault(id: string): Promise<SavedPaymentMethod> {
    return apiPost<SavedPaymentMethod>(`/payments/methods/${id}/default`);
  },
};

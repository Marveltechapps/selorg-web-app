import { launchPaynimoCheckout } from "@/lib/paynimo";
import { apiGet, apiPost } from "./api";

/**
 * Worldline/Paynimo gateway integration (selorg-service
 * src/modules/payments/{payments.routes,payments.controller,worldline.*}.ts).
 * Session create, status poll, complete, and abort call the real backend;
 * `openPaynimoCheckout` loads Paynimo's hosted checkout JS SDK.
 */

export interface WorldlineSessionPayload {
  features: Record<string, unknown>;
  consumerData: {
    deviceId: string;
    token: string;
    returnUrl: string;
    paymentMode: string;
    merchantId: string;
    currency: string;
    consumerId: string;
    consumerMobileNo?: string;
    consumerEmailId?: string;
    txnId: string;
    totalAmount: string;
    items: { itemId: string; amount: string; comAmt: string }[];
    customStyle: Record<string, unknown>;
  };
}

export interface CreateSessionResult {
  paymentId: string;
  orderId: string;
  txnId: string;
  attemptNo: number;
  hashAlgo: string;
  sessionPayload: WorldlineSessionPayload;
}

export interface PaymentStatusResult {
  orderId: string;
  orderPaymentStatus: "paid" | "pending" | "failed" | "cod_pending";
  uiState: "WAITING_FOR_PAYMENT" | "PENDING_VERIFICATION" | "PAID" | "UNKNOWN" | "RETRY_AVAILABLE" | "FAILED";
  recommendedAction: "NONE" | "CREATE_SESSION" | "POLL_STATUS" | "CONTACT_SUPPORT" | "RETRY_PAYMENT" | "OPEN_GATEWAY" | "GO_TO_ORDER";
  latestPayment?: { txnId: string; attemptNo: number; status: string; statusCode?: string; statusMessage?: string; isExpired?: boolean };
}

export interface CompletePaymentResult {
  orderId: string;
  txnId: string;
  status: string;
  statusCode?: string;
  statusMessage?: string;
  hashOk: boolean;
  verificationError?: string;
}

export const paymentService = {
  /** POST /payments/worldline/session — only valid for orders paid by card/upi/digital (not cash/pure-wallet). */
  async createOrderPaymentSession(orderId: string): Promise<CreateSessionResult> {
    return apiPost<CreateSessionResult>("/payments/worldline/session", {
      orderId,
      platform: "web",
    });
  },

  /** GET /payments/worldline/status?orderId= — poll after the SDK reports completion (or on page return). */
  async getPaymentStatus(orderId: string): Promise<PaymentStatusResult> {
    return apiGet<PaymentStatusResult>(`/payments/worldline/status?orderId=${encodeURIComponent(orderId)}`);
  },

  /** POST /payments/worldline/complete — verify the gateway's client-side response server-side. */
  async completePayment(orderId: string, txnId: string, gatewayResponse: object): Promise<CompletePaymentResult> {
    return apiPost<CompletePaymentResult>("/payments/worldline/complete", {
      orderId,
      txnId,
      response: gatewayResponse,
    });
  },

  /** POST /payments/worldline/abort — client-initiated cancel (e.g. user closed the gateway tab). */
  async abortPayment(orderId: string, txnId: string, reason?: string): Promise<void> {
    await apiPost("/payments/worldline/abort", { orderId, txnId, reason });
  },
};

/** Launch Paynimo hosted checkout. Resolves only on SDK load/launch errors — success redirects away. */
export async function openPaynimoCheckout(session: CreateSessionResult): Promise<void> {
  await launchPaynimoCheckout(session.sessionPayload);
}

/** Poll until payment is confirmed, failed, or retries exhausted. */
export async function pollUntilPaymentSettled(
  orderId: string,
  maxAttempts = 8,
  intervalMs = 1500,
): Promise<"paid" | "failed" | "pending"> {
  for (let i = 0; i < maxAttempts; i++) {
    const status = await paymentService.getPaymentStatus(orderId);
    if (status.uiState === "PAID" || status.orderPaymentStatus === "paid") return "paid";
    if (status.uiState === "FAILED" || status.uiState === "RETRY_AVAILABLE") return "failed";
    if (status.orderPaymentStatus === "failed") return "failed";
    if (i < maxAttempts - 1) {
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  }
  return "pending";
}

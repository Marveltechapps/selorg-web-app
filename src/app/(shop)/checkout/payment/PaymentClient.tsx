"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Lock } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useCartTotals } from "@/hooks/useCartTotals";
import { useCheckout } from "@/context/CheckoutContext";
import { useOrders } from "@/context/OrdersContext";
import { PaymentDetailsForm } from "@/components/payment/PaymentDetailsForm";
import { OtpInput } from "@/components/ui/OtpInput";
import { Button } from "@/components/ui/Button";
import { formatMoney } from "@/lib/money";
import type { PaymentMethod } from "@/types";

const METHOD_LABELS: Record<PaymentMethod, string> = {
  upi: "Pay via UPI",
  card: "Pay via Card",
  netbanking: "Pay via Netbanking",
  cod: "Cash on Delivery",
};

export function PaymentClient() {
  const loggedIn = useRequireAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const totals = useCartTotals();
  const { placeOrder, refreshActiveOrder } = useOrders();
  const {
    paymentMethod,
    payForm,
    setPayField,
    payStep,
    payError,
    submitPayment,
    confirmPayOtp,
    retryPayment,
    cancelPayment,
    runRealGatewaySession,
    completeGatewayReturn,
    pollPaymentStatus,
  } = useCheckout();

  const realOrderId = searchParams.get("orderId");
  const isDirect = searchParams.get("direct") === "1";
  const paynimoBridge = searchParams.get("paynimo_bridge") === "1";
  const bridgeStatus = searchParams.get("status");
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;

    if (paynimoBridge && realOrderId) {
      startedRef.current = true;
      void (async () => {
        const returnUrl = typeof window !== "undefined" ? window.location.href : "";
        if (bridgeStatus === "success" || bridgeStatus === "paid") {
          const result = await completeGatewayReturn(realOrderId, returnUrl);
          if (result === "paid") {
            await refreshActiveOrder();
            router.replace(`/checkout/confirmation?orderId=${realOrderId}`);
            return;
          }
        }
        const result = await pollPaymentStatus(realOrderId);
        if (result === "paid") {
          await refreshActiveOrder();
          router.replace(`/checkout/confirmation?orderId=${realOrderId}`);
        }
      })();
      return;
    }

    if (isDirect) {
      startedRef.current = true;
      void (async () => {
        try {
          const id = await placeOrder();
          await refreshActiveOrder();
          router.replace(`/checkout/confirmation?orderId=${id}`);
        } catch {
          router.replace("/checkout");
        }
      })();
      return;
    }

    if (realOrderId) {
      startedRef.current = true;
      void runRealGatewaySession(realOrderId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDirect, realOrderId, paynimoBridge]);

  if (!loggedIn || isDirect) return null;

  const handleOtpConfirm = async () => {
    const success = await confirmPayOtp();
    if (success && !startedRef.current) {
      startedRef.current = true;
      const id = await placeOrder();
      router.push(`/checkout/confirmation?orderId=${id}`);
    }
  };

  const cancelToCheckout = () => {
    cancelPayment();
    router.push("/checkout");
  };

  const retryGateway = () => {
    retryPayment();
    startedRef.current = false;
    if (realOrderId) void runRealGatewaySession(realOrderId);
  };

  return (
    <div className="wrap max-w-[560px] pb-14 pt-[30px]">
      <div className="overflow-hidden rounded-[20px] border border-line bg-white">
        <div className="flex items-center justify-between bg-[#20241c] px-[22px] py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Image src="/selorg-logo.png" alt="Selorg" width={38} height={38} className="rounded-[11px] object-cover" />
            <div>
              <div className="text-sm font-extrabold">Selorg Secure Checkout</div>
              <div className="text-[11px] opacity-70">Payments processed over TLS 1.3</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] opacity-70">Amount</div>
            <div className="text-base font-extrabold">{formatMoney(totals.grand)}</div>
          </div>
        </div>

        {payStep === "details" && !realOrderId ? (
          <div className="px-[22px] py-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-base font-extrabold">{METHOD_LABELS[paymentMethod]}</span>
              <button onClick={cancelToCheckout} className="text-[12.5px] font-bold text-accent-dark">
                Change method
              </button>
            </div>

            <PaymentDetailsForm method={paymentMethod} form={payForm} setField={setPayField} />

            {payError ? (
              <div className="mt-3.5 rounded-[11px] border border-[#ffd9cf] bg-[#fff2ef] px-3.5 py-2.5 text-[12.5px] font-bold text-warn">
                {payError}
              </div>
            ) : null}

            <Button onClick={() => void submitPayment()} className="mt-5 w-full">
              Pay {formatMoney(totals.grand)}
            </Button>
            <button
              onClick={cancelToCheckout}
              className="mt-2.5 w-full text-center text-[13px] font-semibold text-muted"
            >
              Cancel payment
            </button>
            <div className="mt-3.5 flex items-center justify-center gap-1.5 text-[11.5px] text-muted">
              <Lock size={12} /> Your payment details are encrypted and never stored
            </div>
          </div>
        ) : null}

        {payStep === "processing" ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto h-[52px] w-[52px] animate-spin-slow rounded-full border-4 border-[#eeefe7] border-t-accent" />
            <div className="mt-5 text-[17px] font-extrabold">
              {realOrderId ? "Connecting to secure payment…" : "Contacting your bank…"}
            </div>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
              Please don&apos;t refresh or press back.
              <br />
              This usually takes a few seconds.
            </p>
          </div>
        ) : null}

        {payStep === "otp" && !realOrderId ? (
          <div className="px-[22px] py-6">
            <div className="text-[17px] font-extrabold">Verify your payment</div>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
              We&apos;ve sent a 6-digit verification code to your registered mobile number.
            </p>
            <div className="mt-[18px]">
              <OtpInput length={6} value={payForm.otp} onChange={(v) => setPayField("otp", v)} autoFocus />
            </div>
            <div className="mt-2.5 text-center text-[12.5px] text-muted">
              Demo code: <b className="text-accent-dark">123456</b> · any other code fails
            </div>
            {payError ? (
              <div className="mt-3.5 rounded-[11px] border border-[#ffd9cf] bg-[#fff2ef] px-3.5 py-2.5 text-[12.5px] font-bold text-warn">
                {payError}
              </div>
            ) : null}
            <Button onClick={() => void handleOtpConfirm()} className="mt-[18px] w-full">
              Confirm payment
            </Button>
            <button
              onClick={cancelToCheckout}
              className="mt-2.5 w-full text-center text-[13px] font-semibold text-muted"
            >
              Cancel payment
            </button>
          </div>
        ) : null}

        {payStep === "failed" ? (
          <div className="px-6 py-8 text-center">
            <div className="mx-auto flex h-[74px] w-[74px] items-center justify-center rounded-full bg-[#fff2ef] text-warn">
              <AlertTriangle size={32} />
            </div>
            <div className="mt-[18px] text-[19px] font-extrabold">
              {realOrderId ? "Payment not completed" : "Payment failed"}
            </div>
            <p className="mx-auto mt-2 max-w-[340px] text-[13.5px] leading-relaxed text-muted">{payError}</p>
            {realOrderId ? (
              <>
                <p className="mt-2.5 text-[12.5px] text-muted">
                  Your order #{realOrderId} was placed and is waiting for payment.
                </p>
                <Button onClick={retryGateway} size="lg" className="mx-auto mt-5 block w-full max-w-[300px]">
                  Retry payment
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => router.push(`/orders/${realOrderId}`)}
                  size="lg"
                  className="mx-auto mt-2.5 block w-full max-w-[300px]"
                >
                  View order
                </Button>
              </>
            ) : (
              <Button onClick={retryPayment} size="lg" className="mx-auto mt-5 block w-full max-w-[300px]">
                Retry payment
              </Button>
            )}
            <button onClick={cancelToCheckout} className="mt-2.5 text-[13.5px] font-bold text-accent-dark">
              Use a different payment method
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

import { Suspense } from "react";
import { PaymentClient } from "../checkout/payment/PaymentClient";

/** Worldline/Paynimo gateway returnUrl lands here (selorg-service payments.controller). */
export default function PaymentReturnPage() {
  return (
    <Suspense fallback={null}>
      <PaymentClient />
    </Suspense>
  );
}

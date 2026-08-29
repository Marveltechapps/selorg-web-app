import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentClient } from "./PaymentClient";

export const metadata: Metadata = { title: "Payment" };

export default function PaymentPage() {
  return (
    <Suspense>
      <PaymentClient />
    </Suspense>
  );
}

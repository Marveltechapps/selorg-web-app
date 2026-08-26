import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmationClient } from "./ConfirmationClient";

export const metadata: Metadata = { title: "Order Confirmed" };

export default function ConfirmationPage() {
  return (
    <Suspense>
      <ConfirmationClient />
    </Suspense>
  );
}

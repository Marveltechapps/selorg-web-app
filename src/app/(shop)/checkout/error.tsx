"use client";

import { useEffect } from "react";
import { RouteError } from "@/components/ui/RouteError";

export default function CheckoutError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <RouteError
      title="Checkout couldn't load"
      message="Something went wrong while preparing your order. Try again, or go back home and start over."
      reset={reset}
    />
  );
}

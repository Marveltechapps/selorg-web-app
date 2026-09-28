"use client";

import { useEffect } from "react";
import { RouteError } from "@/components/ui/RouteError";

export default function OrdersError({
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
      title="Orders couldn't load"
      message="Something went wrong while opening your orders. Try again, or go back home."
      reset={reset}
    />
  );
}

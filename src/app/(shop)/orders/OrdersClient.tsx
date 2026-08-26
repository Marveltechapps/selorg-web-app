"use client";

import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useOrders } from "@/context/OrdersContext";
import { OrderCard } from "@/components/orders/OrderCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

export function OrdersClient() {
  const loggedIn = useRequireAuth();
  const { orders } = useOrders();

  if (!loggedIn) return null;

  return (
    <div className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-8">
      <h1 className="mb-5 text-xl font-extrabold sm:text-2xl">Your Orders</h1>

      {orders.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title="No orders yet"
          subtitle="Your placed orders will show up here."
          action={
            <Link href="/">
              <Button>Start shopping</Button>
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {orders.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </div>
      )}
    </div>
  );
}

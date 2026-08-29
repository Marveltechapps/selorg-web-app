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
    <div className="mx-auto w-full max-w-[820px] px-4 pb-9 pt-[18px] sm:px-8">
      <h1 className="mb-4 text-[28px] font-extrabold tracking-[-0.7px]">My orders</h1>

      {orders.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title="No orders yet"
          subtitle="Your orders will appear here once you place them."
          action={
            <Link href="/">
              <Button>Start shopping</Button>
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-3.5">
          {orders.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </div>
      )}
    </div>
  );
}

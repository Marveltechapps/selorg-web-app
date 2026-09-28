import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderDetailClient } from "./OrderDetailClient";
import { OrderDetailPageSkeleton } from "@/components/ui/page-skeletons";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orderId: string }>;
}): Promise<Metadata> {
  const { orderId } = await params;
  return { title: `Order #${orderId}` };
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  return (
    <Suspense fallback={<OrderDetailPageSkeleton />}>
      <OrderDetailClient orderId={orderId} />
    </Suspense>
  );
}

"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { useEffect } from "react";
import { useOrders } from "@/context/OrdersContext";
import { useCheckout } from "@/context/CheckoutContext";
import { Button } from "@/components/ui/Button";
import { formatMoney } from "@/lib/money";

export function ConfirmationClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get("orderId");
  const { getOrder } = useOrders();
  const { payTxn } = useCheckout();
  const order = orderId ? getOrder(orderId) : undefined;

  useEffect(() => {
    if (!orderId || !order) {
      router.replace("/");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, order]);

  if (!order) return null;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-14 text-center">
      <span className="flex h-16 w-16 animate-popIn items-center justify-center rounded-full bg-accent-tint text-accent-dark">
        <CheckCircle2 size={34} />
      </span>
      <h1 className="mt-5 text-2xl font-extrabold">Order confirmed!</h1>
      <p className="mt-1.5 text-sm text-muted">
        Order #{order.id} · {order.eta}
      </p>

      <div className="mt-6 w-full rounded-2xl border border-line p-5 text-left">
        <h2 className="mb-3 text-sm font-extrabold">Order summary</h2>
        <div className="flex flex-col gap-2 text-sm">
          {order.items.map((item, i) => (
            <div key={i} className="flex justify-between text-muted">
              <span>
                {item.name} × {item.qty}
              </span>
              <span className="font-semibold text-ink">{formatMoney(item.price * item.qty)}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-between border-t border-line pt-3 text-sm">
          <span className="text-muted">Delivery to</span>
          <span className="text-right font-semibold">
            {order.addr.line}, {order.addr.area}
          </span>
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <span className="text-muted">Payment</span>
          <span className="font-semibold">{order.payment}</span>
        </div>
        {payTxn ? (
          <div className="mt-2 flex justify-between text-sm">
            <span className="text-muted">Transaction ID</span>
            <span className="font-semibold">{payTxn}</span>
          </div>
        ) : null}
        <div className="mt-3 flex justify-between border-t border-line pt-3 text-base font-extrabold">
          <span>Total</span>
          <span>{formatMoney(order.total)}</span>
        </div>
      </div>

      <div className="mt-6 flex w-full gap-3">
        <Link href="/" className="flex-1">
          <Button variant="outline" className="w-full">
            Continue shopping
          </Button>
        </Link>
        <Link href={`/orders/${order.id}`} className="flex-1">
          <Button className="w-full">Track order</Button>
        </Link>
      </div>
    </div>
  );
}

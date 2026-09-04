"use client";

import Image from "next/image";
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
    <div className="mx-auto w-full max-w-[720px] px-4 py-10 sm:py-14">
      <div className="rounded-[22px] border border-line bg-white p-6 text-center sm:p-10">
        <span className="mx-auto flex h-[88px] w-[88px] animate-popIn items-center justify-center rounded-full bg-accent-tint text-accent-dark">
          <CheckCircle2 size={40} />
        </span>
        <h1 className="mt-4.5 text-2xl font-extrabold tracking-tight sm:text-[28px]">
          Order placed successfully!
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Thank you for shopping with Selorg. Your fresh picks are on the way.
        </p>

        <div className="my-5.5 inline-flex gap-6 rounded-2xl bg-black/[0.03] px-6 py-3.5">
          <div className="text-left">
            <div className="text-[11.5px] font-semibold text-muted">Order ID</div>
            <div className="text-[15px] font-extrabold">{order.id}</div>
          </div>
          <div className="border-l border-line" />
          <div className="text-left">
            <div className="text-[11.5px] font-semibold text-muted">Arriving</div>
            <div className="text-[15px] font-extrabold text-accent-dark">{order.eta}</div>
          </div>
        </div>

        <div className="rounded-2xl bg-black/[0.03] p-5 text-left">
          <h2 className="mb-3 text-sm font-extrabold">Order summary</h2>
          <div className="flex flex-col">
            {order.items.map((item, i) => (
              <div key={i} className="flex items-center gap-3 py-2">
                <span
                  className="relative flex h-[42px] w-[42px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#f6f6f0] text-lg"
                  style={item.photo ? undefined : { background: item.bg }}
                >
                  {item.photo ? (
                    <Image src={item.photo} alt={item.name} fill sizes="42px" className="object-cover" />
                  ) : (
                    item.emoji
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-bold leading-tight">{item.name}</div>
                  <div className="text-[11.5px] text-muted">
                    {item.variant} × {item.qty}
                  </div>
                </div>
                <span className="text-[13.5px] font-extrabold">{formatMoney(item.price * item.qty)}</span>
              </div>
            ))}
          </div>
          <div className="my-3 border-t border-dashed border-line" />
          <div className="mb-1.5 flex justify-between text-[13.5px]">
            <span className="text-muted">Delivery to</span>
            <span className="max-w-[60%] text-right font-bold">
              {order.addr.type} · {order.addr.area}
            </span>
          </div>
          <div className="mb-1.5 flex justify-between text-[13.5px]">
            <span className="text-muted">Payment</span>
            <span className="font-bold">{order.payment}</span>
          </div>
          {payTxn ? (
            <div className="mb-1.5 flex justify-between text-[13.5px]">
              <span className="text-muted">Transaction ID</span>
              <span className="font-bold">{payTxn}</span>
            </div>
          ) : null}
          <div className="mt-2 flex justify-between text-base font-extrabold">
            <span>Total paid</span>
            <span>{formatMoney(order.total)}</span>
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <Link href={`/orders/${order.id}`} className="flex-1">
            <Button className="w-full">Track order</Button>
          </Link>
          <Link href="/" className="flex-1">
            <Button variant="secondary" className="w-full">
              Continue shopping
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { useOrders } from "@/context/OrdersContext";
import { decorateOrder } from "@/lib/orders";
import { formatMoney } from "@/lib/money";
import { Badge } from "@/components/ui/Badge";
import type { Order } from "@/types";

export function OrderCard({ order }: { order: Order }) {
  const { cancelOrder, reorder } = useOrders();
  const decorated = decorateOrder(order);

  return (
    <div className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white px-5 py-[18px] transition-shadow hover:shadow-[0_14px_30px_-20px_rgba(40,60,20,0.4)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="text-[15px] font-extrabold">#{order.id}</span>
          <span className="text-[12.5px] text-muted">{order.date}</span>
        </div>
        <Badge tone={decorated.cancelled ? "warn" : decorated.isDelivered ? "accent" : "star"}>
          {order.status}
        </Badge>
      </div>

      <div className="flex items-center gap-3.5">
        <div className="flex -space-x-2">
          {order.items.slice(0, 4).map((item, i) =>
            item.photo ? (
              <span
                key={i}
                className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-white"
              >
                <Image src={item.photo} alt={item.name} fill sizes="36px" className="object-cover" />
              </span>
            ) : (
              <span
                key={i}
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-base"
                style={{ background: item.bg }}
              >
                {item.emoji}
              </span>
            ),
          )}
        </div>
        <div className="flex-1">
          <div className="text-[13.5px] font-bold">{order.items.length} items · {formatMoney(order.total)}</div>
          <div className="mt-0.5 text-[12.5px] text-muted">{order.eta}</div>
        </div>
        <div className="flex gap-2">
          {decorated.canCancel ? (
            <button
              onClick={() => cancelOrder(order.id)}
              className="rounded-[10px] border-[1.5px] border-line px-3.5 py-2.5 text-[12.5px] font-bold text-warn"
            >
              Cancel
            </button>
          ) : (
            <button
              onClick={() => reorder(order.id)}
              className="rounded-[10px] border-[1.5px] border-accent bg-accent-tint px-4 py-2.5 text-[12.5px] font-bold text-accent-dark"
            >
              Reorder
            </button>
          )}
        </div>
      </div>

      <Link
        href={`/orders/${order.id}`}
        className="rounded-[10px] border border-line py-2 text-center text-[12.5px] font-extrabold text-ink"
      >
        View details
      </Link>
    </div>
  );
}

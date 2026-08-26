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
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start justify-between">
        <div>
          <span className="text-sm font-extrabold">#{order.id}</span>
          <span className="ml-2 text-xs text-muted">{order.date}</span>
        </div>
        <Badge tone={decorated.cancelled ? "warn" : decorated.isDelivered ? "accent" : "star"}>
          {order.status}
        </Badge>
      </div>

      <div className="flex -space-x-2">
        {order.items.slice(0, 4).map((item, i) => (
          <span
            key={i}
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-base"
            style={{ background: item.bg }}
          >
            {item.emoji}
          </span>
        ))}
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">{order.items.length} items · {order.eta}</span>
        <span className="font-extrabold">{formatMoney(order.total)}</span>
      </div>

      <div className="flex gap-2.5">
        <Link
          href={`/orders/${order.id}`}
          className="flex-1 rounded-xl border border-line py-2 text-center text-xs font-extrabold"
        >
          View details
        </Link>
        {decorated.canCancel ? (
          <button
            onClick={() => cancelOrder(order.id)}
            className="rounded-xl border-[1.5px] border-line px-3.5 py-2 text-xs font-bold text-warn"
          >
            Cancel
          </button>
        ) : (
          <button
            onClick={() => reorder(order.id)}
            className="rounded-xl bg-accent-tint px-3.5 py-2 text-xs font-extrabold text-accent-dark"
          >
            Reorder
          </button>
        )}
      </div>
    </div>
  );
}

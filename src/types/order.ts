import type { Address } from "./address";

export type OrderStatusLabel =
  | "Placed"
  | "Confirmed"
  | "Packed"
  | "Out for delivery"
  | "Delivered"
  | "Cancelled";

export interface OrderItem {
  name: string;
  emoji: string;
  bg: string;
  qty: number;
  variant: string;
  price: number;
  /** Present for orders placed from the live catalog; seed/demo orders fall back to `emoji`. */
  photo?: string;
}

export interface Order {
  id: string;
  date: string;
  status: OrderStatusLabel;
  statusIndex: number;
  eta: string;
  delivery: number;
  discount: number;
  sub: number;
  total: number;
  payment: string;
  walletUsed?: number;
  /** `name` is the recipient's name from their profile at order time — addresses
   *  themselves don't carry a per-address contact name/phone in selorg-service. */
  addr: Pick<Address, "type" | "line" | "area"> & { name: string };
  items: OrderItem[];
}

export interface OrderTimelineStep {
  label: OrderStatusLabel;
  done: boolean;
  active: boolean;
}

export interface DecoratedOrder extends Order {
  cancelled: boolean;
  isDelivered: boolean;
  canCancel: boolean;
  statusColor: string;
  timeline: OrderTimelineStep[];
}

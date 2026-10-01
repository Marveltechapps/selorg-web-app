import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { Order } from "@/types";

const cancelOrder = vi.fn();
const closeModal = vi.fn();

const baseOrder: Order = {
  id: "ord-1",
  orderNumber: "SEL1",
  date: "30 Sep 2026",
  status: "Order Placed",
  statusIndex: 0,
  eta: "Arriving in 10 min",
  delivery: 0,
  discount: 0,
  sub: 100,
  total: 100,
  payment: "UPI",
  paymentType: "upi",
  onlineAmount: 100,
  paymentStatus: "paid",
  addr: { type: "Home", name: "A", line: "Line", area: "Area" },
  items: [],
};
let currentOrder: Order = baseOrder;

vi.mock("@/context/UIContext", () => ({
  useUI: () => ({
    modal: { type: "cancelOrder", orderId: "ord-1" },
    closeModal,
  }),
}));

vi.mock("@/context/OrdersContext", () => ({
  useOrders: () => ({
    cancelOrder,
    getOrder: (): Order => currentOrder,
  }),
}));

import { CancelOrderModal, refundOptionsFor } from "@/components/orders/CancelOrderModal";

function openRefundStep() {
  fireEvent.click(screen.getByRole("radio", { name: "Ordered by mistake" }));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
}

describe("CancelOrderModal refund confirm", () => {
  beforeEach(() => {
    cancelOrder.mockReset();
    closeModal.mockReset();
    currentOrder = baseOrder;
  });

  it("cancels after Selorg Wallet is selected", async () => {
    cancelOrder.mockResolvedValueOnce(undefined);
    render(<CancelOrderModal />);
    openRefundStep();
    fireEvent.click(screen.getByRole("radio", { name: /Selorg Wallet/ }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm cancel" }));
    expect(cancelOrder).toHaveBeenCalledWith("ord-1", "Ordered by mistake", {
      method: "wallet",
      bankAccount: undefined,
    });
  });

  it("shows a bank error instead of ignoring Confirm cancel", () => {
    render(<CancelOrderModal />);
    openRefundStep();
    fireEvent.click(screen.getByRole("radio", { name: /Account refund/ }));
    const confirm = screen.getByRole("button", { name: "Confirm cancel" });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    expect(screen.getByText("Enter the account holder name")).toBeInTheDocument();
    expect(cancelOrder).not.toHaveBeenCalled();
  });

  it("offers only the wallet refund for a Selorg Wallet order", () => {
    cancelOrder.mockResolvedValueOnce(undefined);
    currentOrder = { ...baseOrder, payment: "Selorg Wallet", paymentType: "wallet", onlineAmount: 0 };
    render(<CancelOrderModal />);
    openRefundStep();
    expect(screen.queryByRole("radio", { name: /Account refund/ })).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Selorg Wallet/ })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("button", { name: "Confirm cancel" }));
    expect(cancelOrder).toHaveBeenCalledWith("ord-1", "Ordered by mistake", {
      method: "wallet",
      bankAccount: undefined,
    });
  });
});

describe("refundOptionsFor", () => {
  it.each([
    ["UPI", "upi", 100, ["wallet", "bank_transfer"]],
    ["Credit/Debit Card", "card", 100, ["wallet", "bank_transfer"]],
    ["Net Banking", "digital", 100, ["wallet", "bank_transfer"]],
    ["Selorg Wallet", "wallet", 0, ["wallet"]],
    ["Selorg Wallet (₹40)\nPhonePe UPI (₹60)", "wallet", 60, ["wallet", "bank_transfer"]],
    ["Cash on Delivery", "cash", 0, []],
  ] as const)("%s → %j", (payment, paymentType, onlineAmount, expected) => {
    expect(refundOptionsFor({ ...baseOrder, payment, paymentType, onlineAmount })).toEqual(expected);
  });

  it("returns no options for unpaid orders", () => {
    expect(refundOptionsFor({ ...baseOrder, paymentStatus: "pending" })).toEqual([]);
  });
});

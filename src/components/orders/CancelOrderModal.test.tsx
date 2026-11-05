import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { Order } from "@/types";

const cancelOrder = vi.fn();
const closeModal = vi.fn();
const getCancelEligibility = vi.fn();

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

vi.mock("@/services/orderService", () => ({
  orderService: {
    getCancelEligibility: (...args: unknown[]) => getCancelEligibility(...args),
  },
}));

import { CancelOrderModal, refundOptionsFor } from "@/components/orders/CancelOrderModal";

function openRefundStep() {
  fireEvent.click(screen.getByRole("radio", { name: "Ordered by mistake" }));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
}

async function allowFreeCancel() {
  getCancelEligibility.mockResolvedValue({
    allowed: true,
    canCancel: true,
    cancellationFee: 0,
    isPastFreeWindow: false,
  });
}

describe("CancelOrderModal refund confirm", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    cancelOrder.mockReset();
    closeModal.mockReset();
    getCancelEligibility.mockReset();
    currentOrder = baseOrder;
    void allowFreeCancel();
  });

  it("cancels after Selorg Wallet is selected", async () => {
    cancelOrder.mockResolvedValueOnce(undefined);
    render(<CancelOrderModal />);
    expect(await screen.findByText(/cancel this order for free/i)).toBeInTheDocument();
    openRefundStep();
    fireEvent.click(screen.getByRole("radio", { name: /Selorg Wallet/ }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm cancel" }));
    expect(cancelOrder).toHaveBeenCalledWith("ord-1", "Ordered by mistake", {
      method: "wallet",
      bankAccount: undefined,
    });
  });

  it("shows a bank error instead of ignoring Confirm cancel", async () => {
    render(<CancelOrderModal />);
    expect(await screen.findByText(/cancel this order for free/i)).toBeInTheDocument();
    openRefundStep();
    fireEvent.click(screen.getByRole("radio", { name: /Account refund/ }));
    const confirm = screen.getByRole("button", { name: "Confirm cancel" });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    expect(screen.getByText("Enter the account holder name")).toBeInTheDocument();
    expect(cancelOrder).not.toHaveBeenCalled();
  });

  it("offers only the wallet refund for a Selorg Wallet order", async () => {
    cancelOrder.mockResolvedValueOnce(undefined);
    currentOrder = { ...baseOrder, payment: "Selorg Wallet", paymentType: "wallet", onlineAmount: 0 };
    render(<CancelOrderModal />);
    expect(await screen.findByText(/cancel this order for free/i)).toBeInTheDocument();
    openRefundStep();
    expect(screen.queryByRole("radio", { name: /Account refund/ })).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Selorg Wallet/ })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("button", { name: "Confirm cancel" }));
    expect(cancelOrder).toHaveBeenCalledWith("ord-1", "Ordered by mistake", {
      method: "wallet",
      bankAccount: undefined,
    });
  });

  it("shows a fee before confirmation and blocks a refused or failed check", async () => {
    getCancelEligibility.mockResolvedValueOnce({
      allowed: true,
      cancellationFee: 15,
      isPastFreeWindow: true,
    });
    const { unmount } = render(<CancelOrderModal />);
    expect(await screen.findByText(/₹15\.00/)).toBeInTheDocument();
    unmount();

    getCancelEligibility.mockResolvedValueOnce({ allowed: false, reason: "Daily cancellation limit reached" });
    const refused = render(<CancelOrderModal />);
    expect(await screen.findByText("Daily cancellation limit reached")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Ordered by mistake" }));
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    refused.unmount();

    getCancelEligibility.mockRejectedValueOnce(new Error("offline"));
    render(<CancelOrderModal />);
    expect(await screen.findByText(/stays unavailable/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Ordered by mistake" }));
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    expect(cancelOrder).not.toHaveBeenCalled();
  });

  it("sends only one cancellation when confirm is clicked twice", async () => {
    cancelOrder.mockResolvedValueOnce(undefined);
    currentOrder = { ...baseOrder, payment: "Cash on Delivery", paymentType: "cash", onlineAmount: 0 };
    render(<CancelOrderModal />);
    expect(await screen.findByText(/cancel this order for free/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Ordered by mistake" }));
    const confirm = screen.getByRole("button", { name: "Confirm cancel" });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    expect(cancelOrder).toHaveBeenCalledTimes(1);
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

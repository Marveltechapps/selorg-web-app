import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { Order } from "@/types";

const cancelOrder = vi.fn();
const closeModal = vi.fn();

vi.mock("@/context/UIContext", () => ({
  useUI: () => ({
    modal: { type: "cancelOrder", orderId: "ord-1" },
    closeModal,
  }),
}));

vi.mock("@/context/OrdersContext", () => ({
  useOrders: () => ({
    cancelOrder,
    getOrder: (): Order => ({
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
      paymentStatus: "paid",
      addr: { type: "Home", name: "A", line: "Line", area: "Area" },
      items: [],
    }),
  }),
}));

import { CancelOrderModal } from "@/components/orders/CancelOrderModal";

function openRefundStep() {
  fireEvent.click(screen.getByRole("radio", { name: "Ordered by mistake" }));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
}

describe("CancelOrderModal refund confirm", () => {
  beforeEach(() => {
    cancelOrder.mockReset();
    closeModal.mockReset();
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
    fireEvent.click(screen.getByRole("radio", { name: /Bank transfer/ }));
    const confirm = screen.getByRole("button", { name: "Confirm cancel" });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    expect(screen.getByText("Enter the account holder name")).toBeInTheDocument();
    expect(cancelOrder).not.toHaveBeenCalled();
  });
});

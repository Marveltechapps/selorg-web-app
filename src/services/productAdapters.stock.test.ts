import { describe, expect, it } from "vitest";
import { toProduct } from "./productAdapters";

describe("customer web stock after a bulk load", () => {
  it("shows store available stock and hides a zero sellable quantity", () => {
    const stocked = toProduct({ availableStock: 1000, stockQuantity: 0, stock: 0, name: "Tomato", price: 20, _id: "p1" });
    const empty = toProduct({ availableStock: 0, stockQuantity: 40, stock: 40, name: "Tomato", price: 20, _id: "p2" });
    expect(stocked.stock).toBe(true);
    expect(empty.stock).toBe(false);
  });
});

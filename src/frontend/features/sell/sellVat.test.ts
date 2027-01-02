// RF-PR-15: how much of a sale is VAT, as «Cómo sale el total» says it.
import { describe, expect, it } from "vitest";
import { lineOf, loadedSell, productOf } from "./sellTestStore";
import type { SellStore } from "./SellContext";

const line = (productId: string, quantity: number, manualPrice: number | null = null) => ({
  ...{ productId, quantity, markup: 100, manualPrice, supplierDiscount: null },
});
const withRate = (store: SellStore, id: string, vatRate: number): void => {
  store.products.value = store.products.value.map((each) => (each.id === id ? { ...each, vatRate } : each));
};

describe("the VAT of the sale", () => {
  it("RF-PR-15: the sum of the products less their cost without VAT and its markup", async () => {
    const store = await loadedSell();
    store.lines.value = [line("p1", 2), line("p7", 10)];
    const net = 2759.44 * 2 * 2 + 890 * 2 * 10;
    const [only, ...others] = store.vatOf(store.lines.value);
    expect([only?.rate, others]).toEqual([21, []]);
    expect(only?.vat).toBeCloseTo(store.subtotal.value - net, 6);
  });

  it("RF-PR-15: each rate on its own, also of a price by hand; a line without a price, nothing yet", async () => {
    const store = await loadedSell();
    withRate(store, "p7", 10.5);
    store.lines.value = [line("p1", 1, 1210), line("p7", 1, 1105), { ...line("p4", 1), markup: null }];
    expect(store.unitPrice(lineOf(store, "p4"))).toBeNull();
    const found = store.vatOf(store.lines.value);
    expect(found.map(({ rate }) => rate)).toEqual([21, 10.5]);
    expect(found[0]?.vat).toBeCloseTo(210, 9);
    expect(found[1]?.vat).toBeCloseTo(105, 9);
  });

  it("RF-PR-16: the catalog brings another rate: the open sale has it at once", async () => {
    const store = await loadedSell();
    store.lines.value = [line("p1", 1)];
    const before = store.subtotal.value;
    withRate(store, "p1", 10.5);
    expect(productOf(store, "p1").vatRate).toBe(10.5);
    expect(store.subtotal.value).toBeCloseTo((before / 1.21) * 1.105, 6);
  });
});

// The lines of the sale in progress (CU-09 steps 1–3, CU-07, RF-VE-02, RF-VE-07, RF-PR-02..RF-PR-06, RF-PR-08,
// RF-PR-10): what each one is worth and what the seller does with them.
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { isSellable } from "./isSellable";
import { lineOf, loadedSell, productOf } from "./sellTestStore";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("the lines of the sale", () => {
  it("CU-09: a new product goes on top with the markup of its last sale (RF-PR-02)", async () => {
    const store = await loadedSell();
    store.addProduct(productOf(store, "p1"));
    expect(store.lines.value[0]).toEqual({
      productId: "p1",
      quantity: 1,
      markup: 100,
      manualPrice: null,
      supplierDiscount: null,
    });
  });

  it("CU-09: a product already in the sale adds one more and says so", async () => {
    const store = await loadedSell();
    store.addProduct(productOf(store, "p3"));
    expect(lineOf(store, "p3").quantity).toBe(2);
    expect(lastToast()?.text).toBe('Se sumó uno más de «Llave ajustable profesional 6" serie 700 Cr-V»');
  });

  it("RF-PR-03: a product never sold has no price yet, and the sale cannot be charged", async () => {
    const store = await loadedSell();
    store.addProduct(productOf(store, "p4"));
    expect(store.unitPrice(lineOf(store, "p4"))).toBeNull();
    expect(store.pendingCount.value).toBe(1);
    expect(store.total.value).toBe(95_000);
    store.setMarkup(lineOf(store, "p4"), 50);
    expect(store.pendingCount.value).toBe(0);
    expect(store.selected.value?.productId).toBe("p4");
  });

  it("RF-VE-07: + and − move by the unit's step, never below one step", async () => {
    const store = await loadedSell();
    store.step(lineOf(store, "p7"), 1);
    expect(lineOf(store, "p7").quantity).toBe(13);
    store.step(lineOf(store, "p3"), -1);
    expect(lineOf(store, "p3").quantity).toBe(1);
  });

  it("RF-VE-07: a quantity can be written; what is not one changes nothing", async () => {
    const store = await loadedSell();
    store.typeQuantity(lineOf(store, "p7"), "2,5");
    store.typeQuantity(lineOf(store, "p3"), "1,5");
    expect([lineOf(store, "p7").quantity, lineOf(store, "p3").quantity]).toEqual([2.5, 1]);
  });

  it("RF-VE-07, ADR-0029 §1: a product with its own step moves by it, not by its unit's", async () => {
    const store = await loadedSell();
    store.products.value = store.products.value.map((product) =>
      product.id === "p7" ? { ...product, saleStep: 0.25 } : product,
    );
    store.step(lineOf(store, "p7"), 1);
    expect(lineOf(store, "p7").quantity).toBe(12.75);
  });

  it("RF-PR-06: the total adds the exact unit prices and is rounded up once", async () => {
    const store = await loadedSell();
    // 15 387,73 + 12,5 × 3 230,70 + 2 × 7 590,57 + 3 × 7 979,65 = 94 891,57 → 95 000.
    expect(store.subtotal.value).toBeCloseTo(94_891.57, 2);
    expect(store.total.value).toBe(95_000);
    store.choosePayment("credit");
    expect(store.total.value).toBe(105_000);
  });

  it("RF-PR-05: a manual price wins; back to the calculated one can be undone", async () => {
    const store = await loadedSell();
    store.setManualPrice(lineOf(store, "p3"), 16_000);
    expect(store.unitPrice(lineOf(store, "p3"))).toBe(16_000);
    store.backToCalculated(lineOf(store, "p3"));
    expect(store.unitPrice(lineOf(store, "p3"))).toBeCloseTo(15_387.73, 2);
    lastToast()?.onUndo?.();
    expect(lineOf(store, "p3").manualPrice).toBe(16_000);
  });

  it("RF-PR-10: a manual price beyond the threshold says how far it is; within it, nothing", async () => {
    const store = await loadedSell();
    expect(store.deviationOf(lineOf(store, "p3"))).toBe(0);
    store.setManualPrice(lineOf(store, "p3"), 30_000);
    expect(store.deviationOf(lineOf(store, "p3"))).toBe(95);
    store.setManualPrice(lineOf(store, "p3"), 16_000);
    expect(store.deviationOf(lineOf(store, "p3"))).toBe(0);
    store.addProduct(productOf(store, "p4"));
    store.setManualPrice(lineOf(store, "p4"), 9000);
    expect(store.deviationOf(lineOf(store, "p4"))).toBe(0);
  });

  it("RF-PR-08: the supplier's last order discount, with one tap, and off again", async () => {
    const store = await loadedSell();
    const before = store.costOf(lineOf(store, "p2"));
    store.setSupplierDiscount(lineOf(store, "p2"), true);
    expect(lineOf(store, "p2").supplierDiscount).toBe(10);
    expect(store.costOf(lineOf(store, "p2"))).toBeCloseTo(before * 0.9, 6);
    store.setSupplierDiscount(lineOf(store, "p2"), false);
    expect(lineOf(store, "p2").supplierDiscount).toBeNull();
  });

  it("RF-PR-08: a supplier never ordered from has no discount to offer", async () => {
    const data = await api.getSellData();
    vi.mocked(api.getSellData).mockResolvedValueOnce({
      ...data,
      settings: { ...pricingSettings, supplierDiscounts: {} },
    });
    const store = await loadedSell();
    store.setSupplierDiscount(lineOf(store, "p2"), true);
    expect(lineOf(store, "p2").supplierDiscount).toBeNull();
  });

  it("CU-09: an empty sale has no line chosen and nothing to charge", async () => {
    const data = await api.getSellData();
    vi.mocked(api.getSellData).mockResolvedValueOnce({ ...data, sale: { lines: [], isCharged: false } });
    const store = await loadedSell();
    expect([store.selected.value, store.total.value]).toEqual([undefined, 0]);
  });

  it("CU-09: a line taken out comes back to its place with «Deshacer»", async () => {
    const store = await loadedSell();
    const line = lineOf(store, "p7");
    store.remove(line);
    expect(store.lines.value.map(({ productId }) => productId)).toEqual(["p3", "p6", "p2"]);
    expect(lastToast()?.text).toBe("Se sacó «Cable unipolar 2,5 mm² celeste»");
    lastToast()?.onUndo?.();
    expect(store.lines.value[1]).toBe(line);
  });

  it("CU-09: the line chosen is the one in detail; once taken out, the first one", async () => {
    const store = await loadedSell();
    store.select(lineOf(store, "p6"));
    expect(store.selected.value?.productId).toBe("p6");
    store.remove(lineOf(store, "p6"));
    expect(store.selected.value?.productId).toBe("p3");
  });

  it("RF-PR-05: each product shows its last manual price; the server's wins over the catalog's", async () => {
    const store = await loadedSell();
    expect(store.productOf(lineOf(store, "p3")).lastManualPrice).toEqual({
      price: 17_000,
      date: "28/11",
      by: "Usuario de prueba",
    });
    expect(store.productOf(lineOf(store, "p6")).lastManualPrice).toBeNull();
  });

  it("RF-VE-02: a discontinued product is sold only while there is stock", async () => {
    const store = await loadedSell();
    expect(isSellable(productOf(store, "p8"))).toBe(false);
    expect(isSellable({ ...productOf(store, "p8"), stock: 2 })).toBe(true);
    expect(isSellable(productOf(store, "p1"))).toBe(true);
  });
});

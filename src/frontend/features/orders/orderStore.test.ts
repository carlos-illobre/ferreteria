// The store of an order (CU-12; ADR-0046 «Stores del frontend»): its lines, discounts and day, each saved as the
// draft it leaves (ADR-0028); what fails to save stays on screen (RF-GE-02).
import { h } from "preact";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { SuggestedProduct } from "@shared/orders/types";
import type { Product } from "@shared/sell/types";
import * as editsApi from "@domain/ProductEdits/productEditsApi";
import * as api from "./api";
import { lineKey } from "./lineKey";
import { OrderContext } from "./OrderContext";
import { failures, loadedOrder, muteSaves, settled } from "./ordersTestStore";
import { useOrder } from "./useOrder";

vi.mock("./mocks/api", { spy: true });
vi.mock("@domain/ProductEdits/mocks/productEditsApi", { spy: true });

beforeAll(muteSaves);
afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

const quantities = (store: Awaited<ReturnType<typeof loadedOrder>>): number[] =>
  store.order.value.lines.map(({ quantity }) => quantity);

describe("what an order shows (CU-12 P-09)", () => {
  it("RF-LP-16: the supplier's products, the ones on offer first, no discontinued ones", async () => {
    const store = await loadedOrder();
    const products = store.supplierProducts.value;
    expect(products[0]?.id).toBe("p2");
    expect(products.every(({ supplier, isDiscontinued }) => supplier === "ERPA" && !isDiscontinued)).toBe(
      true,
    );
    expect(runHook(useOrder, (inner) => h(OrderContext.Provider, { value: store }, inner))).toBe(store);
  });

  it("RF-CO-06: a sent order past its day is late and is read; a draft is not late and changes", async () => {
    const [sent, draft] = [await loadedOrder("P-0041"), await loadedOrder()];
    expect([sent.isLate.value, sent.isDraft.value]).toEqual([true, false]);
    expect([draft.isLate.value, draft.isDraft.value]).toEqual([false, true]);
  });

  it("RF-CO-05: the totals with the discounts, without and with VAT", async () => {
    const { totals } = await loadedOrder();
    expect(totals.value.lines).toBe(5);
    expect(totals.value.withVat).toBeCloseTo(totals.value.net * 1.21);
  });
});

describe("putting the draft together (CU-12, RF-CO-05)", () => {
  it("CU-12: one more or one less of a line, never under one; saved as the draft", async () => {
    const store = await loadedOrder();
    const key = lineKey(store.order.value.lines[0] as never);
    store.step(key, 1);
    expect(quantities(store)[0]).toBe(7);
    for (let step = 0; step < 7; step += 1) store.step(key, -1);
    expect(quantities(store)[0]).toBe(1);
    await settled();
    expect(api.saveDraft).toHaveBeenCalledTimes(8);
    expect(api.saveDraft).toHaveBeenLastCalledWith(store.order.value);
  });

  it("RF-CO-05: the order's discount, and a line's own; the order's are not of its own", async () => {
    const store = await loadedOrder();
    const key = lineKey(store.order.value.lines[1] as never);
    store.setDiscounts([1200]);
    store.setLineDiscounts(key, [2000]);
    expect(store.order.value.lines[1]).toMatchObject({ discounts: [2000], discount: 20 });
    store.setLineDiscounts(key, [1200]);
    expect(store.order.value).toMatchObject({ discount: 12, lines: [{}, { discount: null }, {}, {}, {}] });
    // Worth the same, but others: its own.
    store.setDiscounts([1000, 500]);
    store.setLineDiscounts(key, [1450]);
    expect(store.order.value.lines[1]?.discounts).toEqual([1450]);
    expect(store.order.value).toMatchObject({ discounts: [1000, 500], discount: 14.5 });
  });

  it("RF-CO-05: what is being typed shows in the sum, and is not saved", async () => {
    const store = await loadedOrder();
    store.typedDiscounts.value = [1000, 500];
    expect(store.steps.value.map(({ percent }) => percent)).toEqual([10, 5]);
    expect(store.steps.value[1]?.net).toBe(store.totals.value.net);
    expect(store.order.value.discounts).toEqual([1000]);
    store.typedDiscounts.value = null;
    expect(store.steps.value).toHaveLength(1);
  });

  it("CU-12: a line taken out; «Deshacer» puts it back", async () => {
    const store = await loadedOrder();
    const before = store.order.value.lines;
    store.remove(lineKey(before[0] as never));
    expect(store.order.value.lines).toHaveLength(before.length - 1);
    expect(lastToast()?.text).toBe("Se sacó del pedido");
    lastToast()?.onUndo?.();
    expect(store.order.value.lines).toEqual(before);
  });

  it("RF-LP-16: a product added at its offer's price; added again, one more", async () => {
    const store = await loadedOrder();
    const [onOffer, other] = store.supplierProducts.value as [Product, Product];
    store.add(onOffer);
    expect(lastToast()).toMatchObject({ text: `Se sumó «${onOffer.name}»`, isOk: true });
    const product = { ...other, id: "nuevo" };
    store.add(product);
    store.add(product);
    expect(store.order.value.lines.at(-1)).toMatchObject({ productId: "nuevo", quantity: 2, offer: null });
    expect(store.order.value.lines.find((line) => line.productId === "p2")?.quantity).toBe(21);
  });

  it("RF-CO-01: the expected day", async () => {
    const store = await loadedOrder();
    store.setExpected("2026-12-20");
    expect(store.order.value.expectedOn).toBe("2026-12-20");
  });

  it("RF-VE-10: a code scanned stays with the product", async () => {
    const store = await loadedOrder();
    store.saveBarcode("p3", "7790000000017");
    expect(editsApi.saveBarcode).toHaveBeenCalledWith("p3", "7790000000017");
  });

  it.each(failures)(
    "RF-GE-02: a change that fails to save (%s) stays and offers «Reintentar»",
    async (kind) => {
      const store = await loadedOrder();
      vi.mocked(api.saveDraft).mockRejectedValueOnce(httpFailure(kind));
      store.setDiscounts([3000]);
      await settled();
      expect(store.order.value.discount).toBe(30);
      expect(lastToast()?.text).toBe("No se pudo guardar el pedido");
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
    },
  );
});

describe("the suggested products (RF-IN-07)", () => {
  it("RF-IN-07: one joins with what is missing; «Sumar todos» the rest, with «Deshacer»", async () => {
    const store = await loadedOrder();
    const lines = store.order.value.lines.length;
    const [first, ...rest] = store.suggestions.value as [SuggestedProduct, ...SuggestedProduct[]];
    store.addSuggested(first);
    expect(store.order.value.lines.at(-1)).toMatchObject({
      productId: first.productId,
      quantity: first.missing,
    });
    store.addAllSuggested();
    expect(store.suggestions.value).toEqual([]);
    expect(store.order.value.lines).toHaveLength(lines + 1 + rest.length);
    const toast = lastToast();
    expect(toast?.text).toBe(`Se sumaron ${rest.length} sugeridos`);
    toast?.onUndo?.();
    expect(store.suggestions.value).toEqual(rest);
    expect(store.order.value.lines).toHaveLength(lines + 1);
  });
});

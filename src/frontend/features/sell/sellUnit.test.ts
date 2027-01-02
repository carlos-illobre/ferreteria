// RF-VE-18, RF-VE-07, CU-09, RNF-08, RF-GE-02: what a product is sold by, chosen from its line, and a line whose product changed elsewhere.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as editsApi from "@domain/ProductEdits/productEditsApi";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { unitPatch } from "@shared/sell/unitPatch";
import type { ChosenUnit } from "@shared/sell/unitPatch";
import * as api from "./api";
import { followUnits } from "./followUnits";
import type { SellStore } from "./SellContext";
import { lineOf, loadedSell, productOf } from "./sellTestStore";

vi.mock("./mocks/api", { spy: true });
vi.mock("@domain/ProductEdits/mocks/productEditsApi", { spy: true });

// p3 is a wrench at $ 9.420,10, with 3 in stock; here, a bag.
const id = "p3";
const bag25: ChosenUnit = { unit: "kg", content: 25 };
const units: ChosenUnit = { unit: null, content: null };

const choose = async (store: SellStore, chosen: ChosenUnit): Promise<void> => {
  store.chooseUnit(lineOf(store, id), chosen);
  await vi.advanceTimersByTimeAsync(0);
};
// As the next rows of the catalog bring it, changed on another device.
const changedElsewhere = (store: SellStore, chosen: ChosenUnit): void => {
  store.products.value = store.products.value.map((product) =>
    product.id === id ? { ...product, ...unitPatch(product, chosen) } : product,
  );
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

describe("choosing it from the line", () => {
  it("RF-VE-18: the price, the cost and the stock are of the kilo once saved, and the line keeps its 1", async () => {
    const store = await loadedSell();
    const [price, cost] = [Number(store.unitPrice(lineOf(store, id))), store.costOf(lineOf(store, id))];
    store.chooseUnit(lineOf(store, id), bag25);
    // Not before: a sale charged now goes in the unit the server knows.
    expect(productOf(store, id).unit).toBeNull();
    await vi.advanceTimersByTimeAsync(0);
    expect(editsApi.saveSaleUnit).toHaveBeenCalledExactlyOnceWith(id, bag25);
    const line = lineOf(store, id);
    expect(line).toMatchObject({ quantity: 1, unit: "kg", content: 25 });
    expect(store.unitPrice(line)).toBeCloseTo(price / 25, 9);
    expect(store.costOf(line)).toBeCloseTo(cost / 25, 9);
    expect(productOf(store, id)).toMatchObject({ stock: 75, unit: "kg" });
    expect(lastToast()?.text).toMatch(/^«.+» se vende por kilo$/);
  });

  it("RF-VE-07: the quantity goes by the unit's step at once: 0,3 kg; 0,25 is not one", async () => {
    const store = await loadedSell();
    await choose(store, bag25);
    store.step(lineOf(store, id), -1);
    expect(lineOf(store, id).quantity).toBe(0.9);
    store.typeQuantity(lineOf(store, id), "0,3");
    store.typeQuantity(lineOf(store, id), "0,25");
    expect(lineOf(store, id).quantity).toBe(0.3);
    await choose(store, units);
    expect(lineOf(store, id)).toMatchObject({ quantity: 1, unit: undefined, content: undefined });
  });

  it("RNF-08: «Deshacer» saves the one before and brings the quantity there was", async () => {
    const store = await loadedSell();
    store.step(lineOf(store, id), 1);
    await choose(store, bag25);
    store.typeQuantity(lineOf(store, id), "0,3");
    lastToast()?.onUndo?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(editsApi.saveSaleUnit).toHaveBeenLastCalledWith(id, units);
    expect(lineOf(store, id).quantity).toBe(2);
    expect(productOf(store, id)).toMatchObject({ unit: null, stock: 3, listPrice: 9420.1 });
  });

  it("RF-PR-05: a price by hand is the same money: the one of the bag, by the kilo", async () => {
    const store = await loadedSell();
    store.setManualPrice(lineOf(store, id), 25_000);
    await choose(store, bag25);
    expect(lineOf(store, id).manualPrice).toBe(1000);
  });

  it("RF-GE-02: not saved, nothing changes until «Reintentar»", async () => {
    const store = await loadedSell();
    vi.mocked(editsApi.saveSaleUnit).mockRejectedValueOnce(httpFailure("offline"));
    await choose(store, bag25);
    expect(productOf(store, id).unit).toBeNull();
    expect(lastToast()?.text).toBe("No se pudo guardar la unidad en que se vende");
    await lastToast()?.failure?.onRetry();
    expect(productOf(store, id).unit).toBe("kg");
  });

  it("taken out of the sale meanwhile, only the product changes; of one that is not there, nothing", async () => {
    const store = await loadedSell();
    const line = lineOf(store, id);
    store.chooseUnit(line, bag25);
    store.remove(line);
    await vi.advanceTimersByTimeAsync(0);
    expect(productOf(store, id).unit).toBe("kg");
    expect(store.lines.value.some(({ productId }) => productId === id)).toBe(false);
    store.chooseUnit({ ...line, productId: "gone" }, bag25);
    expect(editsApi.saveSaleUnit).toHaveBeenCalledOnce();
  });
});

describe("a product changed on another screen or device", () => {
  it("RF-VE-18: the line is the same goods for the same money, and it says so", async () => {
    const store = await loadedSell();
    const stop = followUnits(store);
    const total = store.subtotal.value;
    changedElsewhere(store, bag25);
    expect(lineOf(store, id)).toMatchObject({ quantity: 25, unit: "kg", content: 25 });
    expect(store.subtotal.value).toBeCloseTo(total, 6);
    expect(lastToast()?.text).toMatch(/^Cambió cómo se vende «.+»: 1 un\. → 25 kg$/);
    toastList.value = [];
    // What the bag brings, and nothing else: the sale has as many kilos.
    changedElsewhere(store, { unit: "kg", content: 30 });
    expect(lineOf(store, id)).toMatchObject({ quantity: 25, content: 30 });
    expect(toastList.value).toEqual([]);
    changedElsewhere(store, units);
    expect(lastToast()?.text).toContain("25 kg → 0,833 un.");
    stop();
    changedElsewhere(store, bag25);
    expect(lineOf(store, id).quantity).toBe(0.833);
  });

  it("RF-VE-18: chosen here, it is not told as changed elsewhere", async () => {
    const store = await loadedSell();
    const stop = followUnits(store);
    await choose(store, bag25);
    expect(lineOf(store, id).quantity).toBe(1);
    expect(toastList.value.map(({ text }) => text)).toHaveLength(1);
    stop();
  });
});

it("RF-PR-13: the charge says the unit shown, and not what it brings; one added later comes in its unit", async () => {
  const store = await loadedSell();
  await choose(store, bag25);
  const line = lineOf(store, id);
  store.remove(line);
  store.addProduct(productOf(store, id));
  expect(lineOf(store, id)).toMatchObject(bag25);
  const charging = store.charge();
  await vi.advanceTimersByTimeAsync(1000);
  await charging;
  const sent = vi.mocked(api.checkPrices).mock.calls[0]?.[0].lines.find(({ productId }) => productId === id);
  expect(sent).toMatchObject({ unit: "kg", quantity: 1 });
  expect(sent).not.toHaveProperty("content");
});

it("RF-PR-05: the last price by hand is said per unit of now", async () => {
  const typed = { price: 25_000, date: "11/12", by: "usuario2@ejemplo.com" };
  const data = await api.getSellData();
  vi.mocked(api.getSellData).mockResolvedValueOnce({ ...data, manualPrices: { [id]: typed } });
  const store = await loadedSell();
  await choose(store, bag25);
  expect(store.productOf(lineOf(store, id)).lastManualPrice).toMatchObject({ price: 1000 });
});

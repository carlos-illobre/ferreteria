// RF-VE-18, RF-PR-05, RF-PR-13, CU-09: once a product is sold by another unit, what the charge sends and the last price by hand.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import type { ChosenUnit } from "@shared/sell/unitPatch";
import * as api from "./api";
import type { SellStore } from "./SellContext";
import { lineOf, loadedSell, productOf } from "./sellTestStore";

vi.mock("./mocks/api", { spy: true });

// p3 is a wrench at $ 9.420,10, with 3 in stock; here, a bag.
const id = "p3";
const bag25: ChosenUnit = { unit: "kg", content: 25 };

const choose = async (store: SellStore, chosen: ChosenUnit): Promise<void> => {
  store.chooseUnit(lineOf(store, id), chosen);
  await vi.advanceTimersByTimeAsync(0);
};
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

it("RF-PR-13: the charge says the unit shown; one added later comes in its unit", async () => {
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
});

it("RF-PR-05: the last price by hand is said per unit of now", async () => {
  const typed = { price: 25_000, date: "11/12", by: "usuario2@ejemplo.com" };
  const data = await api.getSellData();
  vi.mocked(api.getSellData).mockResolvedValueOnce({ ...data, manualPrices: { [id]: typed } });
  const store = await loadedSell();
  await choose(store, bag25);
  expect(store.productOf(lineOf(store, id)).lastManualPrice).toMatchObject({ price: 1000 });
});

it("RF-VE-18: added again from its page once its unit changed: one more of the new unit, over the same goods", async () => {
  const before = await loadedSell();
  const one = { ...lineOf(before, id), quantity: 1, manualPrice: 50_000 };
  const kept = { lines: [one], payment: null, customerId: null, invoiceType: null };
  const store = await loadedSell(kept as never);
  store.addProduct({ ...productOf(store, id), unit: "kg", content: 25 });
  expect(lineOf(store, id)).toMatchObject({ ...bag25, quantity: 26, manualPrice: 2000 });
});

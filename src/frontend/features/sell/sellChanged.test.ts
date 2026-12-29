// CU-09 step 5: «Cobrar» charges the sale as it was at the tap. One that changes while its prices are checked is not charged: what
// was added would leave the screen without being in it.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import * as api from "./api";
import { loadedSell } from "./sellTestStore";
import type { SellStore } from "./SellContext";

vi.mock("./mocks/api", { spy: true });

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(api.checkPrices).mockImplementationOnce(async () => {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    return { newPrices: [], approval: null };
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

const texts = (): string[] => toastList.value.map(({ text }) => text);

it.each<[string, (store: SellStore) => void]>([
  [
    "one more of a product",
    ({ lines }) => (lines.value = lines.value.map((line) => ({ ...line, quantity: line.quantity + 1 }))),
  ],
  ["how it is paid", ({ paymentId }) => (paymentId.value = "credit")],
  ["the invoice", ({ invoice }) => (invoice.value = "A")],
])("RF-VE-01: %s changes meanwhile: it stays on the screen, and says it", async (_, change) => {
  const store = await loadedSell();
  const charging = store.charge();
  await vi.advanceTimersByTimeAsync(1000);
  change(store);
  const { value: lines } = store.lines;
  await vi.advanceTimersByTimeAsync(1000);
  await charging;
  expect(store.lines.value).toEqual(lines);
  expect(store.isCharging.value).toBe(false);
  expect(texts()).toEqual(["La venta cambió mientras se cobraba: tocá «Cobrar» otra vez"]);
  await vi.advanceTimersByTimeAsync(6000);
  expect(api.saveCharge).not.toHaveBeenCalled();
});

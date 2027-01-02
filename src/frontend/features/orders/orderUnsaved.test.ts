// An order's changes that did not reach the server (CU-12, RF-GE-02; ADR-0028): «Reintentar» saves the last one.
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { unsaved } from "@modules/ui-kit/client/ui/Toast/sendUnsaved";
import { type ToastItem, toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { Order } from "@shared/orders/types";
import * as api from "./api";
import { loadedOrder, muteSaves, settled } from "./ordersTestStore";

vi.mock("./mocks/api", { spy: true });

beforeAll(muteSaves);
afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

const retry = async (toast: ToastItem | undefined): Promise<boolean | undefined> => toast?.failure?.onRetry();

it("RF-GE-02: of two changes that failed, either «Reintentar» saves the last one", async () => {
  const store = await loadedOrder();
  vi.mocked(api.saveDraft)
    .mockRejectedValueOnce(httpFailure("offline"))
    .mockRejectedValueOnce(httpFailure("offline"));
  store.setDiscounts([3000]);
  await settled();
  const first = lastToast();
  store.setDiscounts([3500]);
  await settled();
  await retry(first);
  expect(vi.mocked(api.saveDraft).mock.lastCall?.[0].discount).toBe(35);
});

it("RF-GE-02: a change made while «Reintentar» saves the one before is not taken as saved", async () => {
  const store = await loadedOrder();
  vi.mocked(api.saveDraft).mockRejectedValueOnce(httpFailure("offline"));
  store.setDiscounts([3000]);
  await settled();
  const answer: { late?: (order: Order) => void } = {};
  const slow = new Promise<Order>((done) => (answer.late = done));
  vi.mocked(api.saveDraft).mockReturnValueOnce(slow).mockRejectedValueOnce(httpFailure("offline"));
  const retried = retry(lastToast());
  store.setDiscounts([3500]);
  await settled();
  answer.late?.(store.order.value);
  await retried;
  await retry(lastToast());
  expect(vi.mocked(api.saveDraft).mock.lastCall?.[0].discount).toBe(35);
  expect(api.saveDraft).toHaveBeenCalledTimes(4);
});

it("S11 S-2: a change counts as being saved while it waits its turn too", async () => {
  const store = await loadedOrder();
  const answer: { late?: (order: Order) => void } = {};
  vi.mocked(api.saveDraft).mockReturnValueOnce(new Promise<Order>((done) => (answer.late = done)));
  store.setDiscounts([3000]);
  store.setDiscounts([3500]);
  expect(unsaved().map(({ state }) => state)).toEqual(["waiting", "waiting"]);
  await settled();
  expect(api.saveDraft).toHaveBeenCalledTimes(1);
  answer.late?.(store.order.value);
  await settled();
  expect(unsaved()).toEqual([]);
});

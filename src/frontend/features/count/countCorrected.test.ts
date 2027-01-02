// The store of Inventario, a count just saved and corrected (CU-11, RF-IN-04, RF-IN-05, RF-GE-05, RNF-08): the product is
// still on screen; what the server does not have yet is replaced, what it has is counted again.
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import * as api from "./api";
import { found, loaded, productOf, type } from "./countTestStore";
import { ERASE } from "./typeKey";

vi.mock("./mocks/api", { spy: true });

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

describe("correcting a count just saved (CU-11)", () => {
  const sentCounts = (): unknown[] => vi.mocked(api.saveCount).mock.calls.map(([count]) => count);

  it("RF-IN-04: a digit starts another number; the erase key corrects the one saved", async () => {
    const store = await loaded();
    type(store, ["1", "2"]);
    store.save();
    type(store, ["7"]);
    expect([store.typed.value, store.isPadSaved.value]).toEqual(["7", false]);
    store.save();
    type(store, ["5", ERASE]);
    expect(store.typed.value).toBe("");
    type(store, ["3", "0"]);
    store.save();
    type(store, [ERASE]);
    expect(store.typed.value).toBe("3");
  });

  it("RNF-08: its toast is not over «Guardar» once another number is typed; the count waits to be sent as before", async () => {
    const store = await loaded();
    type(store, ["9"]);
    store.save();
    expect(toastList.value).toHaveLength(1);
    type(store, ["4"]);
    expect(toastList.value).toEqual([]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(sentCounts()).toEqual([{ productId: "p2", quantity: 9, unit: null }]);
    type(store, [ERASE]);
  });

  it("RF-IN-05: before it is sent, only the corrected one goes, compared with the stock there was", async () => {
    const store = await loaded();
    const today = store.today.value;
    store.open(found(store, "p1"));
    const { stock } = found(store, "p1");
    type(store, ["9", "0"]);
    store.save();
    expect(store.saved.value?.isDifferent).toBe(true);
    expect(store.compared.value?.stock).toBe(stock);
    type(store, [...String(stock)]);
    store.save();
    expect(store.saved.value).toEqual({ quantity: stock, isDifferent: false });
    expect(store.today.value).toHaveLength(today.length);
    await vi.advanceTimersByTimeAsync(5000);
    expect(sentCounts()).toEqual([{ productId: "p1", quantity: stock, unit: null }]);
    expect(store.compared.value).toBe(store.product.value);
  });

  it("RNF-08: «Deshacer» of the corrected one goes back to before both: neither was sent", async () => {
    const store = await loaded();
    const today = store.today.value;
    type(store, ["9"]);
    store.save();
    type(store, ["4"]);
    store.save();
    lastToast()?.onUndo?.();
    expect(productOf(store, "p2")).toMatchObject({ stock: null, isCounted: false });
    expect([store.today.value, store.typed.value, store.saved.value]).toEqual([today, "4", null]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.saveCount).not.toHaveBeenCalled();
  });

  it("RF-IN-05: once sent, it is another count, compared with the first; its «Deshacer» goes back to it", async () => {
    const store = await loaded();
    type(store, ["9"]);
    store.save();
    await vi.advanceTimersByTimeAsync(5000);
    type(store, ["4"]);
    store.save();
    expect(store.saved.value).toEqual({ quantity: 4, isDifferent: true });
    lastToast()?.onUndo?.();
    expect(productOf(store, "p2")).toMatchObject({ stock: 9, isCounted: true });
    expect(store.saved.value).toEqual({ quantity: 9, isDifferent: false });
    store.save();
    await vi.advanceTimersByTimeAsync(5000);
    expect(sentCounts()).toEqual([
      { productId: "p2", quantity: 9, unit: null },
      { productId: "p2", quantity: 4, unit: null },
    ]);
  });

  it("RF-GE-05: one that failed goes away with its «Reintentar» once corrected", async () => {
    const store = await loaded();
    vi.mocked(api.saveCount).mockRejectedValueOnce(httpFailure("offline"));
    type(store, ["9"]);
    store.save();
    await vi.advanceTimersByTimeAsync(5000);
    expect(lastToast()?.failure).toBeDefined();
    type(store, ["4"]);
    store.save();
    expect(toastList.value.filter(({ failure }) => failure)).toEqual([]);
  });

  it("RF-GE-05: one on its way when it was corrected fails without a notice", async () => {
    const store = await loaded();
    let fail: (error: Error) => void = vi.fn();
    vi.mocked(api.saveCount).mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
    type(store, ["9"]);
    store.save();
    await vi.advanceTimersByTimeAsync(5000);
    type(store, ["4"]);
    store.save();
    fail(httpFailure("offline"));
    await vi.advanceTimersByTimeAsync(5000);
    expect(toastList.value).toEqual([]);
    expect(sentCounts()).toHaveLength(2);
    expect(store.unsent.value).toEqual({});
  });
});

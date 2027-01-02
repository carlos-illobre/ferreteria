// «Deshacer» of a close in the store of Ventas del día y caja (CU-10, RNF-08, RF-VE-09): the cash register goes back to how it was.
import { describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import * as api from "./api";
import { failures, loaded, resetEachTest } from "./salesTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

const undo = (): void => lastToast()?.onUndo?.();
const retry = async (): Promise<boolean | undefined> => lastToast()?.failure?.onRetry();

describe("«Deshacer» of a close", () => {
  it("RNF-08: «Deshacer» leaves it open again and the server is told", async () => {
    const store = await loaded();
    store.closeCash({ time: "19:05", by: "x", differences: [], late: null }, () => undefined);
    lastToast()?.onUndo?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(store.day.value.close).toBeNull();
    expect(api.reopenCash).toHaveBeenCalledWith("2026-12-11", expect.any(String));
  });

  it("RNF-08: one that had closed by itself goes back to «sin contar», also if a sale refreshed the day", async () => {
    const store = await loaded();
    const uncounted = { time: "18:42", closedWith: "sale" as const, expected: 9000, late: null };
    store.day.value = { ...store.day.value, uncounted };
    store.closeCash({ time: "19:05", by: "x", differences: [], late: null }, () => undefined);
    const fresh = { ...store.day.value, uncounted: null };
    vi.mocked(api.getSalesDay).mockResolvedValueOnce(fresh);
    await store.refresh();
    expect(lastToast()?.undoneText).toBe("La caja volvió a quedar sin contar");
    undo();
    await vi.advanceTimersByTimeAsync(0);
    expect([store.day.value.close, store.day.value.uncounted]).toEqual([null, uncounted]);
  });

  it("RF-VE-12: with another day shown by then, that one stays as it is", async () => {
    const store = await loaded();
    store.closeCash({ time: "19:05", by: "x", differences: [], late: null }, () => undefined);
    await store.showDay("2026-12-09");
    const shown = store.day.value;
    undo();
    await vi.advanceTimersByTimeAsync(0);
    expect(store.day.value).toBe(shown);
    expect(api.reopenCash).toHaveBeenCalledWith("2026-12-11", expect.any(String));
  });

  it.each(failures)("RF-GE-05: the server not told (%s), «Reintentar» tells it", async (kind) => {
    const store = await loaded();
    vi.mocked(api.reopenCash).mockRejectedValueOnce(httpFailure(kind));
    store.closeCash({ time: "19:05", by: "x", differences: [], late: null }, () => undefined);
    undo();
    await vi.advanceTimersByTimeAsync(0);
    expect(lastToast()?.text).toBe("No se pudo volver a abrir la caja");
    expect(await retry()).toBe(true);
  });
});

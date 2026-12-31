// Closing the cash register in the store of Ventas del día y caja (CU-10, RF-VE-09; ADR-0046 «Stores del
// frontend»): with what was counted, «Deshacer» of the close, «Ver el cierre» and what fails.
import { describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { myPermissions } from "@domain/Access/myPermissions";
import * as api from "./api";
import { hasCashButton } from "./hasCashButton";
import { failures, inScreen, loaded, resetEachTest } from "./salesTestStore";
import { useCashCount, type CashCount } from "./useCashCount";

vi.mock("./mocks/api", { spy: true });
const navigate = vi.fn();
vi.mock("@lib/router/useNavigate", () => ({ useNavigate: () => navigate }));
resetEachTest();

const undo = (): void => lastToast()?.onUndo?.();
const retry = async (): Promise<boolean | undefined> => lastToast()?.failure?.onRetry();

describe("closing it (RF-VE-09)", () => {
  it("RF-VE-09: expected by method, the sample count and its differences as typed", async () => {
    const store = await loaded();
    const renders: CashCount[] = [];
    inScreen(store, () => renders[renders.push(useCashCount()) - 1] as CashCount);
    const count = renders[0] as CashCount;
    expect([count.expected.cash, count.expected.mp, count.counted.cash]).toEqual([71000, 70000, "69.000"]);
    expect(count.differences).toEqual([{ paymentMethod: "cash", amount: -2000 }]);
    count.setCounted("cash", "71.000");
    await vi.advanceTimersByTimeAsync(0);
    expect(renders.at(-1)?.differences).toEqual([]);
  });

  it("RF-TE-23: asked again while it is being closed, it is closed once", async () => {
    const store = await loaded();
    const renders: CashCount[] = [];
    inScreen(store, () => renders[renders.push(useCashCount()) - 1] as CashCount);
    renders.at(-1)?.confirm();
    await vi.advanceTimersByTimeAsync(0);
    renders.at(-1)?.confirm();
    await vi.advanceTimersByTimeAsync(900);
    expect(api.saveClose).toHaveBeenCalledTimes(1);
  });

  it("RF-VE-09: an empty count is typed (the real one starts so)", async () => {
    const store = await loaded();
    const sample = vi.mocked(api.countedSample).mockReturnValue(null);
    const count = inScreen(store, () => useCashCount());
    sample.mockRestore();
    expect(count.counted.cash).toBe("");
  });

  it("RF-VE-09: the server closes it; the difference goes to Anomalías and «Ver» takes there", async () => {
    const store = await loaded();
    store.layer.value = { kind: "close" };
    inScreen(store, () => useCashCount()).confirm();
    await vi.advanceTimersByTimeAsync(900);
    expect(api.saveClose).toHaveBeenCalledWith(
      expect.objectContaining({
        day: "2026-12-11",
        counted: expect.arrayContaining([{ paymentMethod: "cash", amount: 69000 }]),
      }),
      expect.any(String),
    );
    expect([store.layer.value, store.day.value.close?.differences]).toEqual([
      null,
      [{ paymentMethod: "cash", amount: -2000 }],
    ]);
    expect(lastToast()?.text).toBe("Caja cerrada · la diferencia quedó en Anomalías");
    lastToast()?.action?.onClick();
    expect(navigate).toHaveBeenCalledWith("/anomalies");
  });

  it("RF-US-22: without «Anomalías del negocio» the close says where the difference went, without «Ver»", async () => {
    const store = await loaded();
    myPermissions.value = new Set(["sales.view", "cash.manage"]);
    store.closeCash(
      { time: "19:05", by: "x", differences: [{ paymentMethod: "cash", amount: -2000 }], late: null },
      navigate,
    );
    myPermissions.value = null;
    expect(lastToast()?.text).toBe("Caja cerrada · la diferencia quedó en Anomalías");
    expect(lastToast()?.action).toBeUndefined();
  });

  it("RF-VE-09: everything matched, it says so", async () => {
    const store = await loaded();
    store.closeCash({ time: "19:05", by: "x", differences: [], late: null }, () => undefined);
    expect(lastToast()?.text).toBe("Caja cerrada · todo coincidió");
  });

  it.each(failures)(
    "RF-GE-02: not closed (%s), the window stays and «Reintentar» closes it",
    async (kind) => {
      const store = await loaded();
      store.layer.value = { kind: "close" };
      vi.mocked(api.saveClose).mockRejectedValueOnce(httpFailure(kind));
      inScreen(store, () => useCashCount()).confirm();
      await vi.advanceTimersByTimeAsync(0);
      expect([store.layer.value, store.day.value.close, lastToast()?.text]).toEqual([
        { kind: "close" },
        null,
        "No se pudo cerrar la caja",
      ]);
      const retried = lastToast()?.failure?.onRetry();
      await vi.advanceTimersByTimeAsync(900);
      expect([await retried, store.layer.value]).toEqual([true, null]);
    },
  );

  it("RNF-08: «Deshacer» leaves it open again and the server is told", async () => {
    const store = await loaded();
    store.closeCash({ time: "19:05", by: "x", differences: [], late: null }, () => undefined);
    lastToast()?.onUndo?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(store.day.value.close).toBeNull();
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

describe("«Ver el cierre»", () => {
  it.each([
    ["RF-VE-09: today's", null, "Cierre de las 19:05 · lo contó Ana"],
    ["RF-VE-12: another day's", "Jueves 10/12", "Cierre del 10/12 a las 19:05 · lo contó Ana"],
  ])("%s", async (_, pastLabel, text) => {
    const store = await loaded();
    store.day.value = {
      ...store.day.value,
      pastLabel,
      close: { time: "19:05", by: "Ana", differences: [], late: null },
    };
    store.showClose();
    expect(lastToast()?.text).toBe(text);
  });

  it("RF-VE-09: not closed, nothing to show", async () => {
    const store = await loaded();
    store.showClose();
    expect(lastToast()).toBeUndefined();
  });
});

describe("the cash register's button (RF-US-22)", () => {
  it("RF-US-22: opening and closing it ask for «Caja»; how it was closed, only for seeing the sales", async () => {
    const { day } = await loaded();
    const closed = { ...day.value, close: { time: "19:05", by: "Ana", differences: [], late: null } };
    myPermissions.value = new Set(["sales.view"]);
    expect([hasCashButton(day.value), hasCashButton(closed)]).toEqual([false, true]);
    myPermissions.value = new Set(["sales.view", "cash.manage"]);
    expect([hasCashButton(day.value), hasCashButton(closed)]).toEqual([true, true]);
    myPermissions.value = null;
  });
});

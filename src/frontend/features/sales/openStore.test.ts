// Opening the cash register in the store of Ventas del día y caja (CU-10, RF-VE-13; ADR-0046 «Stores del
// frontend»): shown at once, sent once «Deshacer» goes by, and what fails to send (RF-GE-05).
import { describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import * as api from "./api";
import type { SalesStore } from "./SalesContext";
import { failures, inScreen, loaded, resetEachTest, sent } from "./salesTestStore";
import { useChange } from "./useChange";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

// Today without its opening, as before «Abrir la caja».
const unopened = async (): Promise<SalesStore> => {
  const store = await loaded();
  store.day.value = { ...store.day.value, opening: null };
  return store;
};

describe("opening the cash register (RF-VE-13)", () => {
  it("RF-VE-13: shown open at once, sent 5 s later with the day shown; the server's answer kept", async () => {
    const store = await unopened();
    store.openCash({ time: "08:15", change: 20000 });
    expect(store.day.value.opening).toEqual({ time: "08:15", change: 20000, by: "Usuario de prueba" });
    expect(lastToast()?.text).toBe("Caja abierta a las 08:15 · cambio $ 20.000");
    vi.mocked(api.saveOpening).mockResolvedValueOnce({
      time: "08:15",
      change: 20000,
      by: "otro@ejemplo.com",
    });
    await sent();
    expect(api.saveOpening).toHaveBeenCalledWith(
      { day: "2026-12-11", time: "08:15", change: 20000 },
      expect.any(String),
    );
    expect(store.day.value.opening?.by).toBe("otro@ejemplo.com");
  });

  it("RF-VE-12: if another day is shown by then, that day stays as it is", async () => {
    const store = await unopened();
    store.openCash({ time: "08:15", change: 20000 });
    await store.showDay("2026-12-09");
    const shown = store.day.value;
    await sent();
    expect(store.day.value).toBe(shown);
  });

  it("RNF-08: «Deshacer» leaves it unopened and nothing is sent", async () => {
    const store = await unopened();
    store.openCash({ time: "08:15", change: 20000 });
    lastToast()?.onUndo?.();
    await sent();
    expect([store.day.value.opening, vi.mocked(api.saveOpening).mock.calls]).toEqual([null, []]);
  });

  it.each(failures)("RF-GE-05: not sent (%s), «Reintentar» sends it", async (kind) => {
    const store = await unopened();
    vi.mocked(api.saveOpening).mockRejectedValueOnce(httpFailure(kind));
    store.openCash({ time: "08:15", change: 20000 });
    await sent();
    expect(lastToast()?.text).toBe("No se pudo abrir la caja");
    await lastToast()?.failure?.onRetry();
    expect(api.saveOpening).toHaveBeenCalledTimes(2);
  });

  it("RF-VE-13: before opening, the change is the one it will open with", async () => {
    const store = await unopened();
    expect(inScreen(store, useChange)).toBe(25000);
  });
});

describe("one that opened by itself (RF-VE-13)", () => {
  const alone = { time: "09:12", by: "Ana", change: 25000, isAutomatic: true };

  it("RF-VE-13: a sale opened it while «Abrir la caja» waited: «Deshacer» leaves it", async () => {
    const store = await unopened();
    store.openCash({ time: "08:15", change: 20000 });
    store.day.value = { ...store.day.value, opening: alone };
    lastToast()?.onUndo?.();
    expect(store.day.value.opening).toBe(alone);
  });

  it("RF-VE-13: its change corrected closes the window and shows what the server kept", async () => {
    const store = await loaded();
    store.layer.value = { kind: "change" };
    vi.mocked(api.saveChange).mockResolvedValueOnce({
      ...{ opening: { ...alone, change: 12000 }, close: null },
      uncounted: { time: "18:42", closedWith: "sale", expected: 12_000, late: null },
    });
    await store.correctChange(12000);
    expect(api.saveChange).toHaveBeenCalledWith({ day: "2026-12-11", change: 12000 }, expect.any(String));
    expect([store.layer.value, store.day.value.opening?.change]).toEqual([null, 12000]);
    expect(store.day.value.uncounted?.expected).toBe(12_000);
    expect(lastToast()?.text).toBe("Cambio corregido: $ 12.000");
  });

  it("RF-VE-12: another day shown by then stays as it is", async () => {
    const store = await loaded();
    const saving = store.correctChange(12000);
    const other = { ...store.day.value, date: "2026-12-09" };
    store.day.value = other;
    await saving;
    expect(store.day.value).toBe(other);
  });

  it.each(failures)("RF-GE-02: not saved (%s), the window stays and «Reintentar» saves it", async (kind) => {
    const store = await loaded();
    store.layer.value = { kind: "change" };
    vi.mocked(api.saveChange).mockRejectedValueOnce(httpFailure(kind));
    await store.correctChange(12000);
    expect([store.layer.value, lastToast()?.text]).toEqual([
      { kind: "change" },
      "No se pudo corregir el cambio",
    ]);
    await lastToast()?.failure?.onRetry();
    expect(store.layer.value).toBeNull();
  });
});

describe("a sale recorded elsewhere (RF-VE-13)", () => {
  it("RF-VE-13: the day comes again, with its filter and its window as they were", async () => {
    const store = await unopened();
    store.filter.value = "digital";
    store.layer.value = { kind: "close" };
    await store.refresh();
    expect(store.day.value.opening?.time).toBe("08:30");
    expect([store.filter.value, store.layer.value]).toEqual(["digital", { kind: "close" }]);
  });

  it("RF-GE-01: if it does not come, what is shown stays, without a notice", async () => {
    const store = await unopened();
    const shown = store.day.value;
    vi.mocked(api.getSalesDay).mockRejectedValueOnce(httpFailure("offline"));
    await store.refresh();
    expect([store.day.value === shown, lastToast()]).toEqual([true, undefined]);
  });

  it("ADR-0027 §3: what waits for its «Deshacer» is not taken off the screen, nor another day shown by then", async () => {
    const store = await unopened();
    store.openCash({ time: "08:15", change: 20000 });
    const waiting = store.day.value;
    await store.refresh();
    expect(store.day.value).toBe(waiting);
    await sent();
    const other = { ...waiting, date: "2026-12-09" };
    const refreshing = store.refresh();
    store.day.value = other;
    await refreshing;
    expect(store.day.value).toBe(other);
  });
});

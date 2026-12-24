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

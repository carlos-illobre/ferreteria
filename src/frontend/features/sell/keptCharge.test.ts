// CU-25 RF-SC-07 RF-SC-08 RF-SC-11 (ADR-0060 §1): «Cobrar» with the function on: written on the device first, by one way only.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { offlineSales } from "@domain/Offline/offlineSales";
import { serverContact } from "@domain/Offline/serverContact";
import { unsaved } from "@modules/ui-kit/client/ui/Toast/sendUnsaved";
import { stoppedSaves } from "@modules/ui-kit/client/ui/Toast/stoppedSaves";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import type { PriceCheck } from "@shared/sell/types";
import * as api from "./api";
import { loadedSell } from "./sellTestStore";
import type { SellStore } from "./SellContext";

vi.mock("./mocks/api", { spy: true });

const texts = (): string[] => toastList.value.map(({ text }) => text);
const charge = async (store: SellStore, ms = 900): Promise<void> => {
  const charging = store.charge();
  await vi.advanceTimersByTimeAsync(ms);
  await charging;
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(offlineSales, "isReady").mockResolvedValue(true);
  vi.spyOn(offlineSales, "add").mockResolvedValue(true);
  vi.spyOn(offlineSales, "undo").mockResolvedValue(true);
  vi.spyOn(offlineSales, "finish").mockResolvedValue();
  serverContact.onAnswer(new Date().toUTCString());
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
  stoppedSaves.clear();
});

describe("a sale the device keeps", () => {
  it("one way only: on the device with what was charged, and never by the charge of always", async () => {
    const store = await loadedSell();
    const { value: total } = store.total;
    await charge(store);
    expect(offlineSales.add).toHaveBeenCalledWith(
      expect.stringMatching(/^[0-9a-f-]{36}$/),
      expect.objectContaining({ total, surcharge: 0, paymentMethod: "cash", customerId: null }),
    );
    expect([texts(), store.lines.value]).toEqual([["Cobrado · $ 95.000"], []]);
    await vi.advanceTimersByTimeAsync(5000);
    const [id] = vi.mocked(offlineSales.add).mock.calls[0] as [string, unknown];
    expect(offlineSales.finish).toHaveBeenCalledWith(id);
    expect([unsaved(), texts()]).toEqual([[], []]);
    expect(api.saveCharge).not.toHaveBeenCalled();
  });

  it("without this device being ready, the charge of always, and nothing kept", async () => {
    vi.mocked(offlineSales.isReady).mockResolvedValue(false);
    await charge(await loadedSell());
    await vi.advanceTimersByTimeAsync(6000);
    expect(api.saveCharge).toHaveBeenCalledOnce();
    expect(offlineSales.add).not.toHaveBeenCalled();
  });

  it("RF-SC-08: «Deshacer» puts the sale back; one that already went, says where to void it", async () => {
    const store = await loadedSell();
    const { value: lines } = store.lines;
    await charge(store);
    toastList.value[0]?.onUndo?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(store.lines.value).toEqual(lines);
    const back = "Se anuló el cobro: la venta volvió a la pantalla";
    expect(texts()).toContain(back);
    toastList.value = [];
    await charge(store);
    // Nothing else says it was undone: the toast's own text would come out either way.
    expect(toastList.value.map(({ undoneText }) => undoneText)).toEqual([undefined]);
    vi.mocked(offlineSales.undo).mockResolvedValueOnce(false);
    toastList.value.findLast(({ onUndo }) => onUndo)?.onUndo?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(store.lines.value).toEqual([]);
    expect(texts()).toContain("Esa venta ya se mandó: anulala en Ventas del día");
    expect(texts()).not.toContain(back);
  });

  it.each([
    ["RF-SC-07: it could not be written", false, "No se pudo guardar: anotala en papel"],
    ["RF-SC-11: past the limit", true, "Pasaron 12 horas sin internet: anotala en papel"],
  ])("%s: it stays on the screen", async (_, isTooLong, text) => {
    vi.spyOn(serverContact, "isTooLong").mockReturnValue(isTooLong);
    vi.mocked(offlineSales.add).mockResolvedValue(false);
    const store = await loadedSell();
    await charge(store);
    expect(texts()).toEqual([text]);
    expect(store.lines.value.length).toBeGreaterThan(0);
    expect(store.isCharging.value).toBe(false);
    expect(unsaved()).toMatchObject([{ state: "failed", kind: "sale" }]);
  });
});

describe("the prices before keeping it", () => {
  it("RF-PR-13: new prices keep the sale on the screen", async () => {
    const store = await loadedSell();
    const [first] = store.products.value;
    vi.mocked(api.checkPrices).mockResolvedValueOnce({ newPrices: [first], approval: null } as PriceCheck);
    await charge(store);
    expect(offlineSales.add).not.toHaveBeenCalled();
  });

  it("RF-SC-07: in a cut nobody waits for the server; without knowing it yet, 3 seconds at most", async () => {
    vi.mocked(api.checkPrices).mockReturnValue(new Promise(() => undefined));
    await charge(await loadedSell(), 3000);
    expect(offlineSales.add).toHaveBeenCalledOnce();
    serverContact.onSilence();
    vi.mocked(api.checkPrices).mockClear();
    await charge(await loadedSell(), 0);
    expect(offlineSales.add).toHaveBeenCalledTimes(2);
    expect(api.checkPrices).not.toHaveBeenCalled();
    serverContact.onAnswer(null);
  });
});

describe("a sale that changes while it is written", () => {
  const changesWhile = async (): Promise<SellStore> => {
    serverContact.onSilence();
    vi.mocked(offlineSales.add).mockImplementationOnce(async () => {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      return true;
    });
    const store = await loadedSell();
    const charging = store.charge();
    await vi.advanceTimersByTimeAsync(1000);
    store.lines.value = store.lines.value.map((line) => ({ ...line, quantity: line.quantity + 1 }));
    await vi.advanceTimersByTimeAsync(1000);
    await charging;
    return store;
  };

  it("RF-SC-07: what was written is undone, and it stays on the screen", async () => {
    const store = await changesWhile();
    const [id] = vi.mocked(offlineSales.add).mock.calls[0] as [string, unknown];
    expect(offlineSales.undo).toHaveBeenCalledWith(id);
    expect(offlineSales.finish).not.toHaveBeenCalled();
    expect(store.lines.value.length).toBeGreaterThan(0);
    expect(texts()).toEqual(["La venta cambió mientras se cobraba: tocá «Cobrar» otra vez"]);
  });

  it("one that already went is charged: never twice", async () => {
    vi.mocked(offlineSales.undo).mockResolvedValueOnce(false);
    const store = await changesWhile();
    expect([store.lines.value, texts()]).toEqual([[], ["Cobrado · $ 95.000"]]);
  });
});

// Asking before charging (CU-09, RF-VE-15): only what the window showed is charged, once and with one key.
import { httpFailure } from "@lib/http/httpFailure";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chargeAsk } from "@domain/ChargeAsk/chargeAsk";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import * as cut from "@domain/Offline/isCutHere";
import { takeSale } from "./actions/takenSale";
import * as api from "./api";
import type { SellStore } from "./SellContext";
import { lineOf, loadedSell, productOf } from "./sellTestStore";

vi.mock("./mocks/api", { spy: true });

const texts = (): string[] => toastList.value.map(({ text }) => text);
const settled = async (going: Promise<void>): Promise<void> => {
  await vi.advanceTimersByTimeAsync(900);
  await going;
};
const asked = async (): Promise<SellStore> => {
  const store = await loadedSell();
  await store.askOrCharge();
  return store;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  toastList.value = [];
  waitingSends.clear();
  chargeAsk.keep({});
});

describe("RF-VE-15: confirming before charging", () => {
  it("«Cobrar» only opens the window; confirmed, what it showed is charged, once", async () => {
    const store = await asked();
    expect([store.isAsking.value, store.isCharging.value, texts()]).toEqual([true, false, []]);
    const shown = takeSale(store);
    const first = store.confirmCharge(shown);
    // There is no «Volver» from it, nor asking again.
    await store.askOrCharge();
    expect(store.isAsking.value).toBe(false);
    const second = store.confirmCharge(shown);
    await settled(first);
    await second;
    expect([store.isAsking.value, store.lines.value, texts()]).toEqual([false, [], ["Cobrado · $ 95.000"]]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.saveCharge).toHaveBeenCalledOnce();
    expect(vi.mocked(api.saveCharge).mock.calls[0]?.[0]).toMatchObject(shown.sale);
  });

  it("with the switch off, it charges at once", async () => {
    chargeAsk.keep({ asksBeforeCharge: false });
    const store = await loadedSell();
    await settled(store.askOrCharge());
    expect([store.isAsking.value, texts()]).toEqual([false, ["Cobrado · $ 95.000"]]);
  });

  it("the sale changed while the window was open: it is not charged, and it asks again with the new one", async () => {
    const store = await asked();
    const shown = takeSale(store);
    store.setInvoice("A");
    await store.confirmCharge(shown);
    expect([store.isAsking.value, texts()]).toEqual([true, []]);
    expect(api.checkPrices).not.toHaveBeenCalled();
    await settled(store.confirmCharge(takeSale(store)));
    expect(texts()).toEqual(["Cobrado · $ 95.000"]);
  });

  it("RF-PR-13: the server has other prices: it is not charged, and it asks again with the new total", async () => {
    const store = await asked();
    vi.mocked(api.checkPrices).mockResolvedValueOnce({
      newPrices: [{ ...productOf(store, "p3"), listPrice: 99_853 }],
      approval: null,
    });
    await settled(store.confirmCharge(takeSale(store)));
    expect([store.isAsking.value, store.oldTotal.value, texts()]).toEqual([true, 95_000, []]);
    await settled(store.confirmCharge(takeSale(store)));
    expect(store.isAsking.value).toBe(false);
    expect(store.lines.value).toEqual([]);
  });

  it("it changed while its prices were being checked: it says so, and asks again", async () => {
    const store = await asked();
    const going = store.confirmCharge(takeSale(store));
    store.step(lineOf(store, "p3"), 1);
    await settled(going);
    expect([store.isAsking.value, store.isAskingAgain.value]).toEqual([true, true]);
    // Closed and asked for with «Cobrar», it does not come by itself any more.
    store.isAsking.value = false;
    await store.askOrCharge();
    expect([store.isAsking.value, store.isAskingAgain.value]).toEqual([true, false]);
    expect(texts()).toEqual(["La venta cambió mientras se cobraba: tocá «Cobrar» otra vez"]);
  });

  it("RF-GE-04: with a new version the window closes, so «Actualizar» can be reached", async () => {
    const store = await asked();
    vi.mocked(api.checkPrices).mockRejectedValueOnce(httpFailure("oldVersion"));
    await settled(store.confirmCharge(takeSale(store)));
    expect([store.isAsking.value, store.lines.value.length]).toEqual([false, 4]);
  });

  it("RF-PR-03: with a price missing by now, it closes and nothing is charged", async () => {
    const store = await asked();
    store.addProduct(productOf(store, "p4"));
    await store.confirmCharge(takeSale(store));
    expect([store.isAsking.value, texts()]).toEqual([false, []]);
  });

  it("RF-SC-01: on account, in a cut that came meanwhile, neither", async () => {
    const store = await asked();
    store.paymentId.value = "account";
    vi.spyOn(cut, "isCutHere").mockReturnValue(true);
    await store.confirmCharge(takeSale(store));
    expect([store.isAsking.value, texts()]).toEqual([false, []]);
  });
});

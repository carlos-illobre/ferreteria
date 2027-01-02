// Charging the sale (CU-09 step 5, RF-PR-13, RF-GE-03, RF-GE-04, RF-GE-05, RNF-08; ADR-0027 §3): the server
// checks the prices first, and the charge goes 5 s later.
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { customers } from "@domain/mocks/customers";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { toastList, type ToastFailure } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import type { Customer } from "@shared/sell/types";
import * as api from "./api";
import { lineOf, loadedSell, productOf } from "./sellTestStore";

vi.mock("./mocks/api", { spy: true });

const [withAccount] = customers as [Customer];
const texts = (): string[] => toastList.value.map(({ text }) => text);
const charged = async (promise: Promise<void>): Promise<void> => {
  await vi.advanceTimersByTimeAsync(900);
  await promise;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

describe("charging", () => {
  it("CU-09 step 5: the screen is free at once; after 5 s the sale goes with its prices", async () => {
    const store = await loadedSell();
    store.setCustomer(withAccount);
    await charged(store.charge());
    expect(api.checkPrices).toHaveBeenCalledOnce();
    expect(store.lines.value).toEqual([]);
    expect(store.customer.value).toBeNull();
    expect(texts()).toEqual(["Cobrado · $ 95.000"]);
    await vi.advanceTimersByTimeAsync(5000);
    const [sale, key] = vi.mocked(api.saveCharge).mock.calls[0] ?? [];
    expect(sale).toMatchObject({
      paymentMethod: "cash",
      invoiceType: "A",
      customerId: "la",
      approval: "approved",
    });
    expect(sale?.lines[0]).toEqual({
      productId: "p3",
      quantity: 1,
      markup: 50,
      manualPrice: null,
      supplierDiscount: null,
      unit: null,
      unitPrice: expect.closeTo(15_387.73, 2),
    });
    expect(key).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("RNF-08: «Deshacer» brings the sale back as it was and nothing is sent", async () => {
    const store = await loadedSell();
    const lines = store.lines.value;
    store.setCustomer(withAccount);
    store.choosePayment("account");
    await charged(store.charge());
    lastToast()?.onUndo?.();
    expect(store.lines.value).toBe(lines);
    expect(store.customer.value).toBe(withAccount);
    expect(store.paymentId.value).toBe("account");
    await vi.advanceTimersByTimeAsync(10_000);
    expect(api.saveCharge).not.toHaveBeenCalled();
  });

  it.each<HttpErrorKind>(["saveFailed", "sessionExpired", "offline"])(
    "RF-GE-05: when the charge cannot be saved (%s), a notice keeps it until «Reintentar»",
    async (kind) => {
      const store = await loadedSell();
      vi.mocked(api.saveCharge).mockRejectedValueOnce(httpFailure(kind));
      await charged(store.charge());
      await vi.advanceTimersByTimeAsync(5000);
      expect(lastToast()?.text).toBe("No se pudo guardar el cobro de $ 95.000");
      const sent = vi.mocked(api.saveCharge).mock.calls[0];
      expect(await (lastToast()?.failure as ToastFailure).onRetry()).toBe(true);
      expect(vi.mocked(api.saveCharge).mock.calls[1]).toEqual(sent);
    },
  );

  it("CU-09: a second tap while it checks does nothing", async () => {
    const store = await loadedSell();
    const first = store.charge();
    await store.charge();
    await charged(first);
    expect(api.checkPrices).toHaveBeenCalledOnce();
  });

  it("RF-PR-13: with new prices nothing is charged; the old ones and total stay to compare", async () => {
    const store = await loadedSell();
    store.setManualPrice(lineOf(store, "p6"), 8000);
    vi.mocked(api.checkPrices).mockResolvedValueOnce({
      newPrices: [
        { id: "p3", listPrice: 9985.3, listIncludesVat: false, vatRate: 21, lastOrderDiscount: 10 },
        { id: "p6", listPrice: 3324.8, listIncludesVat: false, vatRate: 21, lastOrderDiscount: null },
      ],
      approval: null,
    });
    await store.charge();
    expect(productOf(store, "p3").listPrice).toBe(9985.3);
    expect(productOf(store, "p3").name).toBe('Llave ajustable profesional 6" serie 700 Cr-V');
    expect(Object.keys(store.oldPrices.value)).toEqual(["p3"]);
    expect(store.oldPrices.value["p3"]).toBeCloseTo(15_387.73, 2);
    expect(store.oldTotal.value).toBe(96_000);
    expect(store.total.value).toBe(97_000);
    expect(store.lines.value).toHaveLength(4);
    await charged(store.charge());
    expect(store.oldPrices.value).toEqual({});
    expect(store.oldTotal.value).toBeNull();
  });

  it.each<HttpErrorKind>(["saveFailed", "offline"])(
    "RF-GE-03: if the prices cannot be checked (%s), the charge goes and the server checks them",
    async (kind) => {
      const store = await loadedSell();
      vi.mocked(api.checkPrices).mockRejectedValueOnce(httpFailure(kind));
      await store.charge();
      expect(texts()).toEqual(["Cobrado · $ 95.000"]);
      await vi.advanceTimersByTimeAsync(5000);
      expect(vi.mocked(api.saveCharge).mock.calls[0]?.[0]).not.toHaveProperty("approval");
    },
  );

  it("RF-GE-04: with a new version the sale stays on screen for «Actualizar»", async () => {
    const store = await loadedSell();
    vi.mocked(api.checkPrices).mockRejectedValueOnce(httpFailure("oldVersion"));
    await store.charge();
    expect(store.lines.value).toHaveLength(4);
    expect(store.isCharging.value).toBe(false);
    expect(texts()).toEqual([]);
  });

  it("RF-PR-13: the server's prices shown by themselves (the gallery's sample)", async () => {
    const store = await loadedSell();
    store.showNewPrices([
      { id: "p2", listPrice: 2500, listIncludesVat: false, vatRate: 21, lastOrderDiscount: null },
    ]);
    expect(Object.keys(store.oldPrices.value)).toEqual(["p2"]);
  });

  it("CU-09: «Nueva venta» leaves the screen empty", async () => {
    const store = await loadedSell();
    store.isCharged.value = true;
    store.startOver();
    expect(store.isCharged.value).toBe(false);
    expect(store.lines.value).toEqual([]);
  });
});

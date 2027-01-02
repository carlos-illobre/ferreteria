// The store of a product's own screen (CU-08, RF-IN-06, RF-IN-07, RF-IN-08, RF-PR-02, RF-GE-02;
// ADR-0027 §3): what it shows at once, what it saves, what «Deshacer» undoes and what fails to save.
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { h } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { toastList, type ToastFailure } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import * as editsApi from "@domain/ProductEdits/productEditsApi";
import * as api from "./api";
import { createProductRecord } from "./createProductRecord";
import { productRecordActions } from "./productRecordActions";
import { ProductRecordContext, type ProductRecordStore } from "./ProductRecordContext";
import { useProductRecord } from "./useProductRecord";

vi.mock("./mocks/api", { spy: true });
vi.mock("@domain/ProductEdits/mocks/productEditsApi", { spy: true });

const loaded = async (id = "p2"): Promise<ProductRecordStore> => {
  const data = await api.getProductData(id);
  if (!data) throw new Error(`No mock product ${id}`);
  const store = createProductRecord(data);
  return { ...store, ...productRecordActions(store) };
};
const failed = (): ToastFailure => lastToast()?.failure as ToastFailure;
const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];
const place = { location: "Pasillo 4", minStock: 2 };
const writeOff = { productId: "p3", quantity: 2, reason: "Rota" };

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.mocked(editsApi.getPhoto).mockImplementation(async () => new Blob());
  toastList.value = [];
});

describe("the product on screen (CU-06)", () => {
  it("RF-LP-24: its price in doubt, and not any more", async () => {
    const store = await loaded();
    store.markDoubt(true);
    expect(store.file.value.product.isPriceDoubted).toBe(true);
    store.markDoubt(false);
    expect(store.file.value.product.isPriceDoubted).toBeUndefined();
  });

  it("CU-06: every piece of its screen reads the same store", async () => {
    const store = await loaded();
    const around = (inner: preact.ComponentChildren) =>
      h(ProductRecordContext.Provider, { value: store }, inner);
    expect(runHook(useProductRecord, around)).toBe(store);
  });

  it("CU-06: a product that does not exist loads nothing", async () => {
    expect(await api.getProductData("nope")).toBeNull();
  });
});

describe("the % chosen (RF-PR-02)", () => {
  it("RF-PR-02: it shows at once and is remembered for the product", async () => {
    const store = await loaded();
    store.setMarkup(50);
    expect(store.markup.value).toBe(50);
    expect(editsApi.saveMarkup).toHaveBeenCalledWith("p2", 50);
  });

  it.each(failures)("RF-GE-02: not saved (%s), it stays chosen, with «Reintentar»", async (kind) => {
    const store = await loaded();
    vi.mocked(editsApi.saveMarkup).mockRejectedValueOnce(httpFailure(kind));
    store.setMarkup(25);
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo guardar el porcentaje"));
    expect(store.markup.value).toBe(25);
  });
});

describe("where it is and its minimum (RF-IN-06, RF-IN-07)", () => {
  it("RF-IN-06, RF-IN-07: they show at once and are saved", async () => {
    const store = await loaded();
    store.savePlace(place);
    expect(store.file.value).toMatchObject(place);
    expect(editsApi.saveStockPlace).toHaveBeenCalledWith("p2", place, null);
  });

  it.each(failures)("RF-GE-02: not saved (%s), they stay on screen, with «Reintentar»", async (kind) => {
    const store = await loaded();
    vi.mocked(editsApi.saveStockPlace).mockRejectedValueOnce(httpFailure(kind));
    store.savePlace(place);
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo guardar la ubicación y el mínimo"));
    expect(store.file.value).toMatchObject(place);
    expect([await failed().onRetry(), failed().retriedText]).toEqual([
      true,
      "Se guardó la ubicación y el mínimo",
    ]);
  });
});

describe("a write-off (RF-IN-08, ADR-0027 §3)", () => {
  it("RF-IN-08: the units go out of the stock at once and the write-off is sent 5 s later", async () => {
    vi.useFakeTimers();
    const store = await loaded("p3");
    store.writeOff(writeOff);
    expect([store.file.value.product.stock, lastToast()?.text]).toEqual([1, "Se dio de baja 2 un. · Rota"]);
    await vi.advanceTimersByTimeAsync(4900);
    expect(editsApi.saveWriteOff).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(100);
    expect(editsApi.saveWriteOff).toHaveBeenCalledWith({ ...writeOff, unit: null }, expect.any(String));
  });

  it("RNF-08: «Deshacer» puts the units back and nothing is sent", async () => {
    vi.useFakeTimers();
    const store = await loaded("p3");
    store.writeOff(writeOff);
    lastToast()?.onUndo?.();
    await vi.advanceTimersByTimeAsync(5000);
    expect([store.file.value.product.stock, vi.mocked(editsApi.saveWriteOff).mock.calls]).toEqual([3, []]);
  });

  it("ADR-0027 §3: a product never counted goes below nothing; the page hidden sends it at once", async () => {
    const store = await loaded("p2");
    store.writeOff({ ...writeOff, productId: "p2" });
    expect(store.file.value.product.stock).toBe(-2);
    [...waitingSends].forEach(({ send }) => void send());
    expect(editsApi.saveWriteOff).toHaveBeenCalledTimes(1);
    expect(waitingSends.size).toBe(0);
  });

  it.each(failures)("RF-GE-05: not sent (%s), «Reintentar» sends it with the same key", async (kind) => {
    const store = await loaded("p3");
    vi.mocked(editsApi.saveWriteOff).mockRejectedValueOnce(httpFailure(kind));
    store.writeOff(writeOff);
    [...waitingSends].forEach(({ send }) => void send());
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo guardar la baja"));
    expect(store.file.value.product.stock).toBe(1);
    expect(await failed().onRetry()).toBe(true);
    const [first, again] = vi.mocked(editsApi.saveWriteOff).mock.calls;
    expect(again?.[1]).toBe(first?.[1]);
  });
});

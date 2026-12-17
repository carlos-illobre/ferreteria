// The store of Productos (CU-06, RF-VE-01, RF-VE-10, RF-IN-11, RF-IN-14, RF-PR-02; ADR-0046 «Stores del
// frontend»): the products of the device's catalog and their filters, the markup, a barcode and a photo saved,
// and what fails to save.
import { signal } from "@preact/signals";
import { h } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockRows } from "@domain/DeviceCatalog/mocks/mockRows";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { runHook } from "@lib/store/runHook";
import { toastList, type ToastFailure } from "@lib/ui/Toast/toastList";
import type { Product } from "@shared/sell/types";
import * as api from "./api";
import { CatalogContext, type CatalogStore } from "./CatalogContext";
import { catalogActions } from "./catalogActions";
import { createCatalog } from "./createCatalog";
import { stockFilters } from "./stockFilters";
import { useCatalog } from "./useCatalog";
import { useMarkup } from "./useMarkup";

vi.mock("./mocks/api", { spy: true });

const loaded = async (): Promise<CatalogStore> => {
  const catalog = createCatalog(await api.getCatalogData(), signal<Product[]>(mockRows));
  return { ...catalog, ...catalogActions(catalog) };
};
const idsOf = (products: Product[]): string[] => products.map(({ id }) => id);
const productOf = (store: CatalogStore, id: string): Product | undefined =>
  store.products.value.find((product) => product.id === id);
const toast = (): (typeof toastList.value)[number] | undefined => toastList.value.at(-1);
const failed = (): ToastFailure => toast()?.failure as ToastFailure;
const failure = (kind: HttpErrorKind): HttpError =>
  new HttpError({ kind, status: kind === "sessionExpired" ? 401 : 0, code: null, message: kind });
const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];
const provided = (store: CatalogStore) => (inner: preact.ComponentChildren) =>
  h(CatalogContext.Provider, { value: store }, inner);

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("the list and its filters (CU-06, RF-VE-01, RF-IN-14)", () => {
  it("RF-VE-01: every word typed is in the name, the brand or the code, accents and case aside", async () => {
    const store = await loaded();
    store.query.value = "CINTA 3m";
    expect(idsOf(store.shown.value)).toEqual(["p2"]);
    store.query.value = "pza aj";
    expect(idsOf(store.shown.value)).toEqual(["p3"]);
    store.query.value = "";
    expect(store.shown.value).toHaveLength(8);
  });

  it("RF-IN-14: «Sin contar», «Sin stock» and a supplier, which replay the list's entrance", async () => {
    const store = await loaded();
    expect(stockFilters.map(({ label }) => label)).toEqual(["Todos", "Sin contar", "Sin stock"]);
    store.pickStock("uncounted");
    expect(idsOf(store.shown.value)).toEqual(["p2", "p5", "p8"]);
    store.pickStock("out");
    expect(idsOf(store.shown.value)).toEqual(["p4"]);
    store.pickStock("all");
    store.pickSupplier("3GE");
    expect([idsOf(store.shown.value), store.filterKey.value]).toEqual([["p7"], "all|3GE"]);
    store.pickSupplier(null);
    expect(store.filterKey.value).toBe("all|");
  });

  it("CU-06: back from a product, the screen is as it was left", async () => {
    const store = await loaded();
    store.query.value = "disco";
    store.open("p5");
    const again = await loaded();
    expect([again.query.value, again.openId.value]).toEqual(["disco", "p5"]);
    again.query.value = "";
  });

  it("CU-06: a product read by the camera opens in the side card (computer) or its page (phone)", async () => {
    const store = await loaded();
    const wrench = mockRows.find(({ id }) => id === "p3") as Product;
    store.showFound(wrench, false);
    expect([store.openId.value, store.pageId.value, toast()?.text]).toEqual([
      "p3",
      null,
      `Se escaneó «${wrench.name}»`,
    ]);
    store.showFound(wrench, true);
    expect(store.pageId.value).toBe("p3");
  });

  it("CU-06: every piece of Productos reads the same store", async () => {
    const store = await loaded();
    expect(runHook(useCatalog, provided(store))).toBe(store);
  });
});

describe("the markup (RF-PR-02, RF-PR-03)", () => {
  it("RF-PR-02: the one of the last sale, until another is chosen; never sold, no price", async () => {
    const store = await loaded();
    const [cement, glue] = ["p1", "p4"].map((id) => productOf(store, id)) as [Product, Product];
    const first = runHook(() => useMarkup(cement), provided(store));
    expect([first.markup, first.price, first.markups]).toEqual([100, 6677.8448, [300, 200, 100, 50, 25]]);
    first.pick(50);
    expect(runHook(() => useMarkup(cement), provided(store)).markup).toBe(50);
    expect(runHook(() => useMarkup(glue), provided(store))).toMatchObject({ markup: null, price: null });
  });
});

describe("a barcode and a photo (RF-VE-10, RF-IN-11)", () => {
  it("RF-VE-10: the code shows at once and is saved; «Deshacer» saves none again", async () => {
    const store = await loaded();
    store.saveBarcode("p2", "7790000000017");
    expect(productOf(store, "p2")?.barcode).toBe("7790000000017");
    store.saveBarcode("p2", null);
    expect(vi.mocked(api.saveBarcode).mock.calls).toEqual([
      ["p2", "7790000000017"],
      ["p2", null],
    ]);
  });

  it("RF-IN-11: the photo shows at once and is saved", async () => {
    const store = await loaded();
    store.savePhoto("p2", "blob:photo");
    expect(productOf(store, "p2")?.photoUrl).toBe("blob:photo");
    expect(api.savePhoto).toHaveBeenCalledWith("p2", "blob:photo");
  });

  it.each(failures)("RF-GE-02: a code not saved (%s) stays on screen, with «Reintentar»", async (kind) => {
    const store = await loaded();
    vi.mocked(api.saveBarcode).mockRejectedValueOnce(failure(kind));
    store.saveBarcode("p5", "111");
    await vi.waitFor(() => expect(toast()?.text).toBe("No se pudo guardar el código de barras"));
    expect(productOf(store, "p5")?.barcode).toBe("111");
    expect([await failed().onRetry(), failed().retriedText]).toEqual([true, "Se guardó el código de barras"]);
  });

  it.each(failures)(
    "RF-GE-02: a photo not saved (%s) stays on screen; «Reintentar» may fail again",
    async (kind) => {
      const store = await loaded();
      vi.mocked(api.savePhoto).mockRejectedValueOnce(failure(kind)).mockRejectedValueOnce(failure(kind));
      store.savePhoto("p5", "blob:photo");
      await vi.waitFor(() => expect(toast()?.text).toBe("No se pudo guardar la foto"));
      expect(await failed().onRetry()).toBe(false);
      expect(productOf(store, "p5")?.photoUrl).toBe("blob:photo");
    },
  );
});

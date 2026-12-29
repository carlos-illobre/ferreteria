// The store of Productos (CU-06, RF-VE-01, RF-IN-14, RF-PR-02; ADR-0046 «Stores del frontend»): the products of
// the device's catalog and their filters, a product read by the camera and the markup.
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { signal } from "@preact/signals";
import { h } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockRows } from "@domain/DeviceCatalog/mocks/mockRows";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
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
  const catalog = createCatalog(await api.getCatalogData(), {
    products: signal<Product[]>(mockRows),
    prep: signal(null),
    ranks: signal(new Map()),
  });
  return { ...catalog, ...catalogActions(catalog) };
};
const idsOf = (products: Product[]): string[] => products.map(({ id }) => id);
const productOf = (store: CatalogStore, id: string): Product | undefined =>
  store.products.value.find((product) => product.id === id);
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
    expect([store.openId.value, store.pageId.value, lastToast()?.text]).toEqual([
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

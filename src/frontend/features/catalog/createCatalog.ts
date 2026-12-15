import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { createSelection } from "@lib/store/createSelection";
import type { Product } from "@shared/sell/types";
import type { CatalogData } from "./api";
import { filterProducts, type StockFilter } from "./filterProducts";

export interface Catalog {
  data: CatalogData;
  products: Signal<Product[]>;
  query: Signal<string>;
  stock: Signal<StockFilter>;
  supplier: Signal<string | null>;
  // The product in the side card (computer) or in its page (phone).
  openId: Signal<string | null>;
  pageId: Signal<string | null>;
  // The markup chosen for each product (RF-PR-02: remembered for the next sale).
  markups: Signal<Record<string, number | null>>;
  isScanning: Signal<boolean>;
  barcodeId: Signal<string | null>;
  photoId: Signal<string | null>;
  shown: ReadonlySignal<Product[]>;
  // Changes with the stock and supplier filters: the list is drawn anew and its rows replay their entrance
  // (catalog.html). Not with the search: while typing, rows that stay stay and new ones play their own.
  filterKey: ReadonlySignal<string>;
}

// The screen remembers its search while the app is open: back from a product, it is as it was left.
let kept: Pick<Catalog, "query" | "stock" | "supplier" | "openId" | "markups"> | null = null;

const keptOrNew = (data: CatalogData): NonNullable<typeof kept> =>
  (kept ??= {
    query: signal(data.query),
    stock: signal<StockFilter>("all"),
    supplier: signal(data.supplier),
    openId: signal(data.openId),
    markups: signal(Object.fromEntries(data.products.map(({ id, lastMarkup }) => [id, lastMarkup]))),
  });

export const createCatalog = (data: CatalogData): Catalog => {
  const state = keptOrNew(data);
  const products = signal(data.products);
  const shown = computed(() =>
    filterProducts(products.value, {
      stock: state.stock.value,
      supplier: state.supplier.value,
      query: state.query.value,
    }),
  );
  const { openId, pageId } = createSelection(shown, state.openId);
  return {
    data,
    products,
    ...state,
    openId,
    pageId,
    isScanning: signal(false),
    barcodeId: signal(null),
    photoId: signal(null),
    shown,
    filterKey: computed(() => `${state.stock.value}|${state.supplier.value ?? ""}`),
  };
};

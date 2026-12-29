// CU-06 RF-VE-01 RF-IN-14 RF-PR-02: the signals of Productos.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { createSelection } from "@modules/ui-kit/client/store/createSelection";
import type { CatalogPrep } from "@domain/ProductFinder/catalogPrep";
import type { Product } from "@shared/sell/types";
import type { CatalogData } from "./catalogData";
import { createShown, type Shown } from "./createShown";
import type { StockFilter } from "./filterProducts";

// The device's catalog (ADR-0029).
export interface DeviceProducts {
  // An edit shows at once, and the next sync brings the server's row.
  products: Signal<Product[]>;
  // RF-LP-19: while it arrives for the first time.
  prep: ReadonlySignal<CatalogPrep | null>;
  // RF-VE-14: the place of each one among the best sellers.
  ranks: ReadonlySignal<ReadonlyMap<string, number>>;
}

export interface Catalog extends DeviceProducts, Shown {
  data: CatalogData;
  query: Signal<string>;
  stock: Signal<StockFilter>;
  supplier: Signal<string | null>;
  // The product in the side card (computer) or in its page (phone).
  openId: Signal<string | null>;
  pageId: Signal<string | null>;
  // The markup chosen for a product here; until then, the one of its last sale (RF-PR-02).
  markups: Signal<Record<string, number>>;
  isScanning: Signal<boolean>;
  barcodeId: Signal<string | null>;
  photoId: Signal<string | null>;
  // Changes with the stock and supplier filters: the list is drawn anew and its rows replay their entrance.
  // Not with the search: while typing, rows that stay stay and new ones play their own.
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
    markups: signal({}),
  });

export const createCatalog = (data: CatalogData, device: DeviceProducts): Catalog => {
  const state = keptOrNew(data);
  const list = createShown({ ...device, ...state });
  const { openId, pageId } = createSelection(list.shown, state.openId);
  return {
    data,
    ...device,
    ...state,
    ...list,
    openId,
    pageId,
    isScanning: signal(false),
    barcodeId: signal(null),
    photoId: signal(null),
    filterKey: computed(() => `${state.stock.value}|${state.supplier.value ?? ""}`),
  };
};

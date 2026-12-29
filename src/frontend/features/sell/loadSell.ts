// CU-09 RF-GE-04 RF-US-07: Vender opens with the sale kept on the device (or, in mocks mode, the invented one) and
// the product another screen sent to it. Their products must be in the device's catalog: a page just opened
// reads it first; a line whose product is no longer there is dropped.
import type { Signal } from "@preact/signals";
import { deviceRows, syncCatalog } from "@domain/DeviceCatalog/deviceCatalog";
import type { Product } from "@shared/sell/types";
import { createSell } from "./createSell";
import { keptSale, type KeptSale } from "./keptSale";
import type { SellStore } from "./SellContext";
import { sellDataNow } from "./sellDataNow";
import { sellActions } from "./sellActions";
import { takeProductToAdd } from "./takeProductToAdd";

const knownLines = (kept: KeptSale | null): KeptSale | null => {
  const known = new Set(deviceRows.value.map(({ id }) => id));
  return kept && { ...kept, lines: kept.lines.filter(({ productId }) => known.has(productId)) };
};

const isPlacing = (kept: KeptSale | null, addId: string | null): boolean =>
  Boolean(kept?.lines.length) || addId !== null;

export const loadSell = async (): Promise<SellStore> => {
  const addId = takeProductToAdd();
  const data = await sellDataNow();
  const kept = keptSale();
  if (isPlacing(kept, addId) && deviceRows.value.length === 0) await syncCatalog();
  const sell = createSell(data, deviceRows as Signal<Product[]>, knownLines(kept));
  const store = { ...sell, ...sellActions(sell) };
  const added = deviceRows.value.find(({ id }) => id === addId);
  if (added) store.addProduct(added);
  return store;
};

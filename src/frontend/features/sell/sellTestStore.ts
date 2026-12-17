// Tests only (ADR-0046): Vender's store on its mocks, with the device's invented catalog.
import { signal } from "@preact/signals";
import { mockRows } from "@domain/DeviceCatalog/mocks/mockRows";
import type { Product, SaleLine } from "@shared/sell/types";
import * as api from "./api";
import { createSell } from "./createSell";
import type { KeptSale } from "./keptSale";
import type { SellStore } from "./SellContext";
import { sellActions } from "./sellActions";

export const loadedSell = async (kept: KeptSale | null = null): Promise<SellStore> => {
  const sell = createSell(await api.getSellData(), signal<Product[]>(mockRows), kept);
  return { ...sell, ...sellActions(sell) };
};

export const lineOf = (store: SellStore, productId: string): SaleLine =>
  store.lines.value.find((line) => line.productId === productId) as SaleLine;

export const productOf = (store: SellStore, productId: string): Product =>
  store.products.value.find(({ id }) => id === productId) as Product;

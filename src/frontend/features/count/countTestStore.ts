// Tests only (ADR-0046): Inventario's store on the mocks, with the products of the device's catalog.
import { signal } from "@preact/signals";
import { mockRows } from "@domain/DeviceCatalog/mocks/mockRows";
import type { Product } from "@shared/sell/types";
import { getCountData } from "./api";
import type { CountStore } from "./CountContext";
import { countActions } from "./countActions";
import { createCount } from "./createCount";

export const loaded = async (): Promise<CountStore> => {
  const store = createCount(await getCountData(), signal<Product[]>(mockRows));
  return { ...store, ...countActions(store) };
};

export const productOf = (store: CountStore, id: string): Product | undefined =>
  store.products.value.find((product) => product.id === id);

// The keys of the keypad, one by one.
export const type = (store: CountStore, keys: string[]): void => keys.forEach(store.press);

// A product the mocks have.
export const found = (store: CountStore, id: string): Product => productOf(store, id) as Product;

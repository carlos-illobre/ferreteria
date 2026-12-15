import type { Product } from "@shared/sell/types";
import type { CountStore } from "./createCount";

export const patchProduct = (store: CountStore, id: string, patch: Partial<Product>): void => {
  store.products.value = store.products.value.map((each) => (each.id === id ? { ...each, ...patch } : each));
};

// RF-LP-24: «precio en duda» at once in the device's catalog, for the finders and the sale; the server's own row comes with the next sync.
import type { Product } from "@shared/sell/types";
import { deviceRows } from "../DeviceCatalog/deviceCatalog";

export const withDoubt = <One extends Pick<Product, "isPriceDoubted">>(
  product: One,
  isDoubted: boolean,
): One => {
  const marked = { ...product };
  if (isDoubted) marked.isPriceDoubted = true;
  else delete marked.isPriceDoubted;
  return marked;
};

export const markDoubted = (productId: string, isDoubted: boolean): void => {
  deviceRows.value = deviceRows.value.map((row) => (row.id === productId ? withDoubt(row, isDoubted) : row));
};

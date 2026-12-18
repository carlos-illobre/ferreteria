// CU-09
// RF-PR-13: the server's answer to «Cobrar» when a list was imported meanwhile: the wrench and the
// silicone went up (the latter also has a manual price in the gallery sample, so it does not change).
import { products } from "@domain/mocks/products";
import type { Product } from "@shared/sell/types";

const raised = (id: string, listPrice: number): Product => ({
  ...(products.find((product) => product.id === id) as Product),
  listPrice,
  listDate: "importada hoy, 10:05",
});

export const newPrices: Product[] = [raised("p3", 9985.3), raised("p6", 3324.8)];

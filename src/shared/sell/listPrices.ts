// RF-VE-18, RF-PR-13: the list price of a product as it is sold, with what the list says and how much that brings when a person
// chose it; the same in the catalogue's rows and where the server prices.
import { perSaleUnit } from "./perSaleUnit";
import type { Product } from "./types";

export const listPrices = (
  listed: number,
  content: number | null,
): Pick<Product, "listPrice" | "listedPrice" | "content"> =>
  content === null
    ? { listPrice: listed }
    : { listPrice: perSaleUnit(listed, content), listedPrice: listed, content };

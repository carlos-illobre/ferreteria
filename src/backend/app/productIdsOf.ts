// RF-CC-04: the products some account sales have, each once.
import type { OpenSale } from "./openSales";

export const productIdsOf = (sales: OpenSale[]): string[] => [
  ...new Set(sales.flatMap(({ lines }) => lines.map(({ productId }) => productId))),
];

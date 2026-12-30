// RF-VE-01 RF-VE-10 RF-LP-19: what a code read gives. A device whose catalog is not in yet (its first download)
// cannot tell an unknown code from one still on its way: it waits, and looks it up once the catalog is in.
import type { Product } from "@shared/sell/types";
import { codesOf } from "../BarcodeText/codesOf";

export type ScanAnswer = { product: Product } | "waiting" | "unknown";

export interface ScanAnswerFacts {
  code: string;
  products: Product[];
  // isCatalogReady (domain/DeviceCatalog).
  isReady: boolean;
}

export const scanAnswer = ({ code, products, isReady }: ScanAnswerFacts): ScanAnswer => {
  const product = products.find((each) => codesOf(each).includes(code));
  if (product) return { product };
  return isReady ? "unknown" : "waiting";
};

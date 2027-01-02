// RF-VE-19: who a sale is of, as its window says it: who charged it or, of one from paper, who loaded it, which does not say who
// sold. Null: nobody knows, and nothing is said.
import type { DaySale } from "@shared/sales/types";

export const whoText = ({ seller, loadedBy }: Pick<DaySale, "seller" | "loadedBy">): string | null => {
  if (seller) return `Vendió ${seller.name}`;
  return loadedBy === null ? null : `Cargó ${loadedBy}`;
};

// CU-07 RF-PR-01 RF-PR-02 RF-PR-03
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { Product } from "@shared/sell/types";
import { useCatalog } from "./useCatalog";

export interface Markup {
  markup: number | null;
  // The unit price with it (RF-PR-01); null until one is chosen (RF-PR-03).
  price: number | null;
  markups: number[];
  pick: (markup: number) => void;
}

// The markup of a product in Productos: the one of its last sale, until another is chosen (RF-PR-02).
export const useMarkup = (product: Product): Markup => {
  const catalog = useCatalog();
  const markup = catalog.markups.value[product.id] ?? product.lastMarkup;
  return {
    markup,
    price: priceFromCost(product, markup, null).unitPrice,
    markups: catalog.data.settings.markups,
    pick: (value) => catalog.setMarkup(product.id, value),
  };
};

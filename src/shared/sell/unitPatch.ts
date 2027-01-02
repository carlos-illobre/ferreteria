// RF-VE-18, RF-PR-13: a product as the screens show it once it is sold by another unit: its prices per unit and its stock, as
// the server works them out.
import { listedPriceOf } from "./listedPriceOf";
import { listPrices } from "./listPrices";
import { manualPriceIn } from "./manualPriceIn";
import { productUnits } from "./productUnits";
import type { Product, SaleUnit } from "./types";

// Units go without content: what the list says.
export interface ChosenUnit {
  unit: SaleUnit | null;
  content: number | null;
}

type UnitFields = Pick<
  Product,
  "unit" | "saleStep" | "stock" | "supplierSuggestedPrice" | "lastManualPrice" | "listPrice"
> &
  Required<Pick<{ [Key in "listedPrice" | "content"]: number | undefined }, "listedPrice" | "content">>;

export const unitPatch = (product: Product, to: ChosenUnit): UnitFields => {
  const times = productUnits(product, to);
  const { stock, supplierSuggestedPrice: suggested, lastManualPrice: manual } = product;
  return {
    unit: to.unit,
    ...{ listedPrice: undefined, content: undefined },
    ...listPrices(listedPriceOf(product), to.content),
    saleStep: null,
    stock: stock === null ? null : Math.round(stock * times * 1000) / 1000,
    supplierSuggestedPrice: suggested === null ? null : suggested / times,
    lastManualPrice: manual && manualPriceIn(manual, to),
  };
};

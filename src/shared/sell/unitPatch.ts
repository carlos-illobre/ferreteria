// RF-VE-18, RF-PR-13: a product as the screens show it once it is sold by another unit: its prices per unit and its stock, as
// the server works them out.
import { listedPriceOf } from "./listedPriceOf";
import { listPrices } from "./listPrices";
import { manualPriceIn } from "./manualPriceIn";
import { perSaleUnit } from "./perSaleUnit";
import type { Product, SaleUnit } from "./types";
import { unitTimes } from "./unitTimes";

// Units go without content: what the list says.
export interface ChosenUnit {
  unit: SaleUnit | null;
  content: number | null;
  // In the same unit: what it brought was wrong, and so the stock and the minimum; false, it brings another quantity now.
  isCorrection?: boolean | undefined;
}

type UnitFields = Pick<
  Product,
  "unit" | "saleStep" | "stock" | "supplierSuggestedPrice" | "lastManualPrice" | "listPrice" | "minStock"
> &
  Required<Pick<{ [Key in "listedPrice" | "content"]: number | undefined }, "listedPrice" | "content">>;

// In thousandths, as the server keeps them.
const amountsOf = ({ stock, minStock }: Product, times: number): Pick<Product, "stock" | "minStock"> => {
  const inNew = (quantity: number): number => Math.round(quantity * times * 1000) / 1000;
  return {
    stock: stock === null ? null : inNew(stock),
    ...(minStock === undefined ? {} : { minStock: inNew(minStock) }),
  };
};

// The supplier suggests it for what the list says.
const suggestedOf = ({ supplierSuggestedPrice: price, content }: Product, to: ChosenUnit): number | null =>
  price === null ? null : perSaleUnit(price * (content ?? 1), to.content);

export const unitPatch = (product: Product, to: ChosenUnit): UnitFields => ({
  unit: to.unit,
  ...{ listedPrice: undefined, content: undefined },
  ...listPrices(listedPriceOf(product), to.content),
  saleStep: null,
  ...amountsOf(product, unitTimes(product, to)),
  supplierSuggestedPrice: suggestedOf(product, to),
  lastManualPrice: product.lastManualPrice && manualPriceIn(product.lastManualPrice, to),
});

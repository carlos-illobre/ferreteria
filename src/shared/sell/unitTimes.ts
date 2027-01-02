// RF-VE-18, ADR-0023 §8: what the stock and the minimum are multiplied by when a product is sold by another unit. In the same unit with another content,
// nothing: a kilo is a kilo; but if what it brought was wrong, neither were they of that many bags.
import { productUnits } from "./productUnits";
import type { ChosenUnit } from "./unitPatch";
import type { SoldBy } from "./types";

export const unitTimes = (product: SoldBy, to: ChosenUnit): number =>
  to.isCorrection && product.unit === to.unit
    ? Number(to.content) / Number(product.content)
    : productUnits(product, to);

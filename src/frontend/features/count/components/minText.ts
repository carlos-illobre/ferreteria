import { formatDecimal } from "@lib/format/formatDecimal";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { StockPlace } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";

// RF-IN-07, as the count says it: «Mínimo 10 un.» or «Sin mínimo».
export const minText = (product: Product, place: StockPlace | undefined): string => {
  const min = place?.minStock ?? null;
  return min === null ? "Sin mínimo" : `Mínimo ${formatDecimal(min)} ${unitLabel(product)}`;
};

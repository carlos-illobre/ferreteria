// CU-11
// RF-IN-07, as the count says it: «Mínimo 10 un.» or «Sin mínimo».
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import { placeNow } from "@shared/catalog/placeNow";
import type { StockPlace } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";

export const minText = (product: Product, place: StockPlace | undefined): string => {
  const { minStock: min } = placeNow(place, product);
  return min === null ? "Sin mínimo" : `Mínimo ${formatDecimal(min)} ${unitLabel(product)}`;
};

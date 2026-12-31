// CU-11 RF-IN-04 RF-IN-05: a count saved, as the card and the toast say it: «Guardado: 12 un.».
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { Product } from "@shared/sell/types";

export interface SavedCount {
  quantity: number;
  // The difference went to Anomalías.
  isDifferent: boolean;
}

export const savedText = (product: Pick<Product, "unit">, quantity: number): string =>
  `Guardado: ${formatDecimal(quantity)} ${unitLabel(product)}`;

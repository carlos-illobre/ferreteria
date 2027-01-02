// CU-09, CU-07, RF-PR-13, ADR-0029 §6: the server prices each line with its own data and the rules of
// shared/sell; a line priced otherwise on the device is one whose price changed. Compared in ten-thousandths of a
// peso, as they are stored (ADR-0023). Each line, in the unit its screen showed, which may not be the product's any more (RF-VE-18):
// the same goods for the same money.
import type { Kysely } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import { lineUnitPrice } from "@shared/sell/lineUnitPrice";
import { priceFactsFor } from "@shared/sell/priceFactsFor";
import type { ChargeLine } from "@shared/sell/types";
import { toE4 } from "@shared/units/toE4";
import { soldByOf } from "@backend/app/soldByOf";
import type { OwnUnit } from "@backend/app/unitOfRow";
import { sellProducts, type SellableOptions, type SellProduct } from "@backend/app/sellProducts";

export interface PricedLine {
  line: ChargeLine;
  // What prices it is per unit of the line (soldBy).
  product: SellProduct;
  soldBy: OwnUnit;
  // The server's exact unit price (RF-PR-01); a manual price wins (RF-PR-05).
  unitPrice: number;
  // RF-PR-13: the server's own price when the line was charged at the approved one, which differed.
  newPrice: number | null;
}

const priced = (line: ChargeLine, known: SellProduct, soldBy: OwnUnit): PricedLine => {
  const product = priceFactsFor(soldBy, known);
  const unitPrice = lineUnitPrice(line, product);
  // RF-PR-03: the device does not let a line without price be charged.
  if (unitPrice === null) throw new ApiError(400, "line_without_price", "A line of the sale has no price.");
  return { line, product, soldBy, unitPrice, newPrice: null };
};

export const isPriceChanged = ({ line, unitPrice }: PricedLine): boolean =>
  toE4(unitPrice) !== toE4(line.unitPrice);

// RF-PR-13, ADR-0027 §3: charged at the price the server approved before the 5 s of «Deshacer».
export const atApprovedPrice = (priced: PricedLine): PricedLine =>
  isPriceChanged(priced)
    ? { ...priced, unitPrice: priced.line.unitPrice, newPrice: priced.unitPrice }
    : priced;

export const pricedLines = async (
  db: Kysely<Database>,
  lines: ChargeLine[],
  options: SellableOptions = {},
): Promise<PricedLine[]> => {
  const products = await sellProducts(db, [...new Set(lines.map(({ productId }) => productId))], options);
  const found: PricedLine[] = [];
  for (const line of lines) {
    const product = products.get(line.productId) as SellProduct;
    found.push(priced(line, product, await soldByOf(db, product, line.unit)));
  }
  return found;
};

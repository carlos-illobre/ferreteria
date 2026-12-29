// CU-09, CU-07, RF-PR-13, ADR-0029 §6: the server prices each line with its own data and the rules of
// shared/sell; a line priced otherwise on the device is one whose price changed. Compared in ten-thousandths of a
// peso, as they are stored (ADR-0023).
import type { Kysely } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import { lineUnitPrice } from "@shared/sell/lineUnitPrice";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { ChargeLine } from "@shared/sell/types";
import { toE4 } from "@shared/units/toE4";
import { sellProducts, type SellableOptions, type SellProduct } from "@backend/app/sellProducts";

export interface PricedLine {
  line: ChargeLine;
  product: SellProduct;
  // The server's exact unit price (RF-PR-01); a manual price wins (RF-PR-05).
  unitPrice: number;
  // What the product costs with VAT (ADR-0039 §2).
  cost: number;
  // The price from the cost at the line's markup, to compare a manual price with (RF-PR-10).
  suggested: number | null;
  // RF-PR-13: the server's own price when the line was charged at the approved one, which differed.
  newPrice: number | null;
}

const priced = (line: ChargeLine, product: SellProduct): PricedLine => {
  const unitPrice = lineUnitPrice(line, product);
  // RF-PR-03: the device does not let a line without price be charged.
  if (unitPrice === null) throw new ApiError(400, "line_without_price", "A line of the sale has no price.");
  const { withVat, unitPrice: suggested } = priceFromCost(product, line.markup, line.supplierDiscount);
  return { line, product, unitPrice, cost: withVat, suggested, newPrice: null };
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
  return lines.map((line) => priced(line, products.get(line.productId) as SellProduct));
};

// RF-PR-01, RF-PR-08: what prices a product, from its row: the list price (none yet for a provisional product read
// without one), whether it includes VAT, its rate and the discount of the last order sent with it
// (lastOrderDiscounts, in hundredths of a percent).
import type { Selectable } from "kysely";
import type { Database } from "@backend/db/schema";
import type { PriceFacts } from "@shared/sell/types";
import { fromE2 } from "@shared/units/fromE2";

type PricedRow = Pick<
  Selectable<Database["product"]>,
  "id" | "list_price_e4" | "is_list_with_vat" | "vat_rate_e2"
>;

export const priceFactsOf = (row: PricedRow, lastOrderDiscountE2: number | null): PriceFacts => ({
  id: row.id,
  listPrice: (row.list_price_e4 ?? 0) / 10_000,
  listIncludesVat: row.is_list_with_vat === 1,
  vatRate: row.vat_rate_e2 / 100,
  lastOrderDiscount: fromE2(lastOrderDiscountE2),
});

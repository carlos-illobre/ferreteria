// CU-09, CU-10, RF-PR-01, RF-PR-08: the products of a sale's lines as the server prices them: the list price and its
// VAT, and the discount of the last order sent with each one (lastOrderDiscounts, as the catalog rows). A charge in
// Vender and the paper sales of Ventas del día use them. A line of a product that does not exist answers 404; one
// not for sale, 409 (RF-VE-06).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { ProductStatus } from "@shared/catalog/types";
import type { PriceFacts } from "@shared/sell/types";
import { ApiError } from "@modules/request-guard/server/apiError";
import { lastOrderDiscounts } from "./lastOrderDiscounts";
import { priceFactsOf } from "./priceFactsOf";

type Db = Kysely<Database>;

export interface SellProduct extends PriceFacts {
  name: string;
  status: ProductStatus;
}

const productRows = (db: Db, ids: string[]) =>
  db
    .selectFrom("product")
    .select(["id", "name", "status", "list_price_e4", "is_list_with_vat", "vat_rate_e2"])
    .select(["unit", "unit_content_milli"])
    .where("id", "in", ids)
    .execute();

export interface SellableOptions {
  // Sold already, without internet: whether it is for sale today, the caller decides (RF-SC-16).
  isAnyStatus?: boolean;
}

const refusalOf = (status: ProductStatus | undefined, isAnyStatus: boolean): ApiError | null => {
  if (!status) return new ApiError(404, "product_not_found", "A product of the sale does not exist.");
  if (status !== "notForSale" || isAnyStatus) return null;
  return new ApiError(409, "not_for_sale", "A product of the sale is not for sale.");
};

const mustBeSellable = (
  ids: string[],
  found: Map<string, SellProduct>,
  { isAnyStatus = false }: SellableOptions,
): void => {
  for (const id of ids) {
    const refusal = refusalOf(found.get(id)?.status, isAnyStatus);
    if (refusal) throw refusal;
  }
};

export const sellProducts = async (
  db: Db,
  ids: string[],
  options: SellableOptions = {},
): Promise<Map<string, SellProduct>> => {
  const [rows, discounts] = await Promise.all([productRows(db, ids), lastOrderDiscounts(db, ids)]);
  const found = new Map(
    rows.map((row): [string, SellProduct] => [
      row.id,
      { ...priceFactsOf(row, discounts.get(row.id) ?? null), name: row.name, status: row.status },
    ]),
  );
  mustBeSellable(ids, found, options);
  return found;
};

// CU-09, RF-PR-01, RF-PR-08: the products of a sale's lines as the server prices them: the list price and its VAT,
// and the discount of the last order sent with each one (the rule of the catalog rows, app/catalogRows.ts).
// A line of a product that does not exist answers 404; one not for sale, 409 (RF-VE-06).
import type { Kysely } from "kysely";
import { ApiError } from "@backend/app/apiError";
import type { Database } from "@backend/db/schema";
import type { ProductStatus } from "@shared/catalog/types";
import type { PriceFacts } from "@shared/sell/types";

type Db = Kysely<Database>;

export interface SellProduct extends PriceFacts {
  name: string;
  status: ProductStatus;
}

// RF-PR-08: the last order sent wins (its line's discount, or the order's).
const lastOrderDiscounts = async (db: Db, ids: string[]): Promise<Map<string, number>> => {
  const lines = await db
    .selectFrom("purchase_order_line as line")
    .innerJoin("purchase_order as purchase", "purchase.id", "line.order_id")
    .select(["line.product_id", "line.discount_e2 as line_e2", "purchase.discount_e2 as order_e2"])
    .where("line.product_id", "in", ids)
    .where("purchase.status", "in", ["sent", "partial", "received"])
    .orderBy("purchase.sent_day")
    .orderBy("purchase.created_at")
    .execute();
  return new Map(lines.map(({ product_id, line_e2, order_e2 }) => [product_id, line_e2 ?? order_e2]));
};

const productRows = (db: Db, ids: string[]) =>
  db
    .selectFrom("product")
    .select(["id", "name", "status", "list_price_e4", "is_list_with_vat", "vat_rate_e2"])
    .where("id", "in", ids)
    .execute();

const mustBeSellable = (ids: string[], found: Map<string, SellProduct>): void => {
  for (const id of ids) {
    const product = found.get(id);
    if (!product) throw new ApiError(404, "product_not_found", "A product of the sale does not exist.");
    if (product.status === "notForSale")
      throw new ApiError(409, "not_for_sale", "A product of the sale is not for sale.");
  }
};

export const sellProducts = async (db: Db, ids: string[]): Promise<Map<string, SellProduct>> => {
  const [rows, discounts] = await Promise.all([productRows(db, ids), lastOrderDiscounts(db, ids)]);
  const found = new Map(
    rows.map((row): [string, SellProduct] => {
      const discountE2 = discounts.get(row.id);
      return [
        row.id,
        {
          id: row.id,
          name: row.name,
          status: row.status,
          // A provisional product read without a price has none yet (RF-PR-08).
          listPrice: (row.list_price_e4 ?? 0) / 10_000,
          listIncludesVat: row.is_list_with_vat === 1,
          vatRate: row.vat_rate_e2 / 100,
          lastOrderDiscount: discountE2 === undefined ? null : discountE2 / 100,
        },
      ];
    }),
  );
  mustBeSellable(ids, found);
  return found;
};

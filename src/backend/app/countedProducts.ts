// RF-IN-10, RF-IN-03: the products already counted, with only what the progress of the inventory needs of each: its stock
// and what its cost comes from (RF-PR-08). A linked provisional one is not a product any more (RF-CO-08).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { PriceFacts } from "@shared/sell/types";
import { fromE2 } from "@shared/units/fromE2";
import { fromE4 } from "@shared/units/fromE4";
import { lastOrderDiscounts } from "./lastOrderDiscounts";

export interface CountedProduct extends PriceFacts {
  stock: number;
}

export const countedProducts = async (db: Kysely<Database>): Promise<CountedProduct[]> => {
  const counted = db.selectFrom("product").where("is_counted", "=", 1).where("linked_product_id", "is", null);
  const rows = await counted
    .select(["id", "stock_milli", "list_price_e4", "is_list_with_vat", "vat_rate_e2"])
    .orderBy("id")
    .execute();
  const discounts = await lastOrderDiscounts(db, counted.select("id"));
  return rows.map((row) => ({
    id: row.id,
    stock: row.stock_milli / 1000,
    listPrice: fromE4(row.list_price_e4) ?? 0,
    listIncludesVat: row.is_list_with_vat === 1,
    vatRate: row.vat_rate_e2 / 100,
    lastOrderDiscount: fromE2(discounts.get(row.id) ?? null),
  }));
};

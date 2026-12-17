// CU-16, RF-RE-02 «avance del inventario», as Inventario measures it (RF-IN-10, RF-IN-03): of the sales of the last
// days (parameter), the share whose product is counted (each product weighs the sales it went in, RF-IN-13); how many
// products are counted and their stock at the base of the price (list minus the last order's discount, RF-PR-08).
// A provisional product linked to a listed one is no longer a product of its own (RF-CO-08).
import type { Kysely } from "kysely";
import { lastOrderDiscounts } from "@backend/app/lastOrderDiscounts";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import { addDays } from "@shared/dates/addDays";
import type { BusinessToday } from "@shared/reports/types";
import { priceFromCost } from "@shared/sell/priceFromCost";
import { fromE2 } from "@shared/units/fromE2";

type Db = Kysely<Database>;
type Progress = Pick<BusinessToday, "countedShare" | "countedProducts" | "countedValue">;

// In how many sales since a day each product went, voided ones aside, and whether it is counted.
const salesByProduct = (db: Db, fromDay: string) =>
  db
    .selectFrom("sale_line as line")
    .innerJoin("sale", "sale.id", "line.sale_id")
    .innerJoin("product", "product.id", "line.product_id")
    .select(["product.is_counted", "product.linked_product_id"])
    .select((eb) => eb.fn.count<number | string>("sale.id").distinct().as("sales"))
    .where("sale.day", ">=", fromDay)
    .where("sale.voided_at", "is", null)
    .groupBy(["product.id", "product.is_counted", "product.linked_product_id"])
    .execute();

const countedProducts = (db: Db) =>
  db
    .selectFrom("product")
    .select(["id", "list_price_e4", "is_list_with_vat", "vat_rate_e2", "stock_milli"])
    .where("is_counted", "=", 1)
    .where("linked_product_id", "is", null)
    .execute();

type CountedRow = Awaited<ReturnType<typeof countedProducts>>[number];

// A stock below zero is worth nothing; a provisional product read without a price has none yet.
const valueOf = (rows: CountedRow[], discounts: Map<string, number>): number =>
  rows.reduce((value, row) => {
    const facts = {
      id: row.id,
      listPrice: (row.list_price_e4 ?? 0) / 10_000,
      listIncludesVat: row.is_list_with_vat === 1,
      vatRate: row.vat_rate_e2 / 100,
      lastOrderDiscount: fromE2(discounts.get(row.id) ?? null),
    };
    return value + (Math.max(row.stock_milli, 0) / 1000) * priceFromCost(facts, null, null).base;
  }, 0);

export const inventoryProgressOf = async (db: Db, today: string): Promise<Progress> => {
  const days = (await readParams(db)).days / 10_000;
  const sold = await salesByProduct(db, addDays(today, 1 - days));
  const counted = await countedProducts(db);
  const discounts = await lastOrderDiscounts(
    db,
    counted.map(({ id }) => id),
  );
  // PostgreSQL answers counts as text.
  const all = sold.reduce((sum, row) => sum + Number(row.sales), 0);
  const done = sold
    .filter((row) => row.is_counted === 1 && row.linked_product_id === null)
    .reduce((sum, row) => sum + Number(row.sales), 0);
  return {
    countedShare: all === 0 ? 0 : Math.round((done / all) * 100),
    countedProducts: counted.length,
    countedValue: Math.round(valueOf(counted, discounts)),
  };
};

// CU-16, RF-RE-02 «productos más vendidos»: the products that brought in the most money in some business days, adding
// up their lines at the unit price they were sold at, voided sales and what came back aside; the six first.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { PeriodReport } from "@shared/reports/types";

const SHOWN = 6;

export const topSoldOf = async (
  db: Kysely<Database>,
  range: { from: string; to: string },
): Promise<PeriodReport["topSold"]> => {
  const returned = db
    .selectFrom("sale_return_line")
    .select("sale_line_id")
    .select((eb) => eb.fn.sum<number>("quantity_milli").as("milli"))
    .groupBy("sale_line_id")
    .as("back");
  // The sales of those days first, and only their lines after (as in salesOfRange); the names, at the end.
  const sums = db
    .selectFrom("sale")
    .crossJoin("sale_line as line")
    .leftJoin(returned, "back.sale_line_id", "line.id")
    .select("line.product_id")
    .select((eb) => {
      const kept = eb.parens("line.quantity_milli", "-", eb.fn.coalesce("back.milli", eb.lit(0)));
      // Ten-thousandths of a peso per line, so a year's sum stays a safe integer.
      return eb.fn
        .sum<number | string>(eb(eb.parens("line.unit_price_e4", "*", kept), "/", eb.lit(1000)))
        .as("e4");
    })
    .whereRef("line.sale_id", "=", "sale.id")
    .where("sale.day", ">=", range.from)
    .where("sale.day", "<=", range.to)
    .where("sale.voided_at", "is", null)
    .groupBy("line.product_id")
    .as("sold");
  const rows = await db
    .selectFrom(sums)
    .innerJoin("product", "product.id", "sold.product_id")
    .select(["product.name", "sold.e4"])
    .orderBy("sold.e4", "desc")
    .orderBy("product.name")
    .limit(SHOWN)
    .execute();
  // PostgreSQL answers sums as text; a product all given back brought in nothing.
  return rows
    .map(({ name, e4 }) => ({ name, amount: Math.round(Number(e4) / 10_000) }))
    .filter(({ amount }) => amount > 0);
};

// RF-RE-03, CU-16: the fixed costs paid in some business days (a recurring one still to confirm is not paid), by
// category in Administración's order, the categories without costs aside.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { PeriodReport } from "@shared/reports/types";

export const fixedCostsOf = async (
  db: Kysely<Database>,
  range: { from: string; to: string },
): Promise<PeriodReport["fixedCostsByCategory"]> => {
  const rows = await db
    .selectFrom("fixed_cost as cost")
    .leftJoin("fixed_cost_category as category", "category.name", "cost.category")
    .select("cost.category")
    .select((eb) => eb.fn.sum<number | string>("cost.amount_cents").as("cents"))
    .where("cost.paid_day", ">=", range.from)
    .where("cost.paid_day", "<=", range.to)
    .groupBy(["cost.category", "category.position"])
    // A category taken out of Administración keeps its costs, last.
    .orderBy((eb) => eb.fn.coalesce("category.position", eb.lit(1_000_000)))
    .orderBy("cost.category")
    .execute();
  // PostgreSQL answers sums as text.
  return rows.map(({ category, cents }) => ({ category, amount: Math.round(Number(cents) / 100) }));
};

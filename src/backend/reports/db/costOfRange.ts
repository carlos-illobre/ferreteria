// RF-RE-02, ADR-0039 §2: what the goods of the sales of some business days cost when they were sold, the returned ones
// aside, in ten-thousandths of a peso (each line without its fraction, so a year's sum stays a safe integer).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { returnedMilli } from "./returnedMilli";
import { isSoldIn, type SalesRange } from "./salesOfRange";

type Db = Kysely<Database>;

// The sales of those days are read first, and only their lines after (crossJoin: SQLite keeps that order; without the
// data's statistics it would go through every line ever sold, RNF-20 `time.server`).
const soldCost = (db: Db, range: SalesRange) =>
  db
    .selectFrom("sale")
    .crossJoin("sale_line as line")
    .select((eb) => {
      const cost = eb.parens("line.unit_cost_e4", "*", eb.ref("line.quantity_milli"));
      return eb.fn.sum<number | string | null>(eb(cost, "/", eb.lit(1000))).as("e4");
    })
    .whereRef("line.sale_id", "=", "sale.id")
    .where(isSoldIn(range))
    .executeTakeFirstOrThrow();

// What the returns take away: few lines, so they are read from the returns and not looked for in each line sold.
const returnedCost = (db: Db, range: SalesRange) =>
  db
    .selectFrom(returnedMilli(db, range))
    .crossJoin("sale_line as line")
    .crossJoin("sale")
    .select((eb) => {
      const whole = eb.parens("line.unit_cost_e4", "*", eb.ref("line.quantity_milli"));
      const left = eb.parens("line.quantity_milli", "-", eb.ref("back.milli"));
      const kept = eb.parens("line.unit_cost_e4", "*", left);
      const lost = eb(eb(whole, "/", eb.lit(1000)), "-", eb(kept, "/", eb.lit(1000)));
      return eb.fn.sum<number | string | null>(lost).as("e4");
    })
    .whereRef("line.id", "=", "back.sale_line_id")
    .whereRef("sale.id", "=", "line.sale_id")
    .where(isSoldIn(range))
    .executeTakeFirstOrThrow();

export const costOfRange = async (db: Db, range: SalesRange): Promise<number> => {
  const [sold, returned] = await Promise.all([soldCost(db, range), returnedCost(db, range)]);
  // PostgreSQL answers sums as text; null without sales.
  return Number(sold.e4) - Number(returned.e4);
};

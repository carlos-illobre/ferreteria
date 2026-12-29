// RF-VE-08: how much came back of each line sold in some business days, in thousandths of its unit, to join to the lines.
import type { AliasedExpression, Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { SalesRange } from "./salesOfRange";

interface ReturnedLine {
  sale_line_id: string;
  milli: number;
}

// From the sales of those days to their returns (crossJoin keeps SQLite in that order): a day never reads them all.
export const returnedMilli = (
  db: Kysely<Database>,
  range: Pick<SalesRange, "from" | "to">,
): AliasedExpression<ReturnedLine, "back"> =>
  db
    .selectFrom("sale")
    .crossJoin("sale_return")
    .crossJoin("sale_return_line as line")
    .select("line.sale_line_id")
    .select((eb) => eb.fn.sum<number>("line.quantity_milli").as("milli"))
    .whereRef("sale_return.sale_id", "=", "sale.id")
    .whereRef("line.return_id", "=", "sale_return.id")
    .where("sale.day", ">=", range.from)
    .where("sale.day", "<=", range.to)
    .groupBy("line.sale_line_id")
    .as("back");

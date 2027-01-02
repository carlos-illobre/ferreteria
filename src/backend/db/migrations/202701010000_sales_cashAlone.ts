// RF-VE-09, RF-VE-13: a cash register opened by itself by a sale (which one) and one closed by itself, without counting: the last sale of
// its day, when it was really written, the sale that made it and what each method should have had. closed_at stays null: nobody
// counted it, so the version before shows it open, with its count still to do, and never «Todo coincidió»; closed there by hand, it is an
// ordinary close here. It adds columns and a table (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

const columns = ["opening_sale_id", "auto_closed_at", "auto_written_at", "auto_closing_sale_id"];

export const up = async (db: Kysely<unknown>): Promise<void> => {
  for (const column of columns)
    await db.schema.alterTable("cash_register").addColumn(column, "text").execute();
  await db.schema
    .createTable("cash_expected")
    .addColumn("day", "text", (column) => column.notNull().references("cash_register.day"))
    .addColumn("payment_method", "text", (column) => column.notNull())
    .addColumn("expected_cents", "integer", (column) => column.notNull())
    .addPrimaryKeyConstraint("cash_expected_pk", ["day", "payment_method"])
    .modifyEnd(strictTable())
    .execute();
};

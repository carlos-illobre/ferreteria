// RF-VE-08, RF-VE-09: voiding a sale of the notebook on a later day, whether its money was given back: 0, it was not, and that day's cash
// does not move. Null: nobody was asked (any other void, and the ones from before): it was. It adds a column (ADR-0021 §3).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("sale").addColumn("is_void_money_back", "integer").execute();
};

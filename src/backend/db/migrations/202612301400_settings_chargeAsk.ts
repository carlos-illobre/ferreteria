// Whether each user confirms before charging a sale (RF-VE-15): without a row, they do.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("user_charge_ask")
    .addColumn("user_id", "text", (column) =>
      column.primaryKey().notNull().references("authorized_user.id").onDelete("cascade"),
    )
    .addColumn("is_on", "integer", (column) => column.notNull())
    .addColumn("updated_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};

// Whether each user goes on selling without internet on their computers (RF-SC-02, ADR-0060): without a row, they do.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("user_offline")
    .addColumn("user_id", "text", (column) =>
      column.primaryKey().notNull().references("authorized_user.id").onDelete("cascade"),
    )
    .addColumn("is_on_computer", "integer", (column) => column.notNull())
    .addColumn("updated_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};

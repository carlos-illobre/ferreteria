// The keys each user changed of the keyboard shortcuts (CU-24 part B, RF-TE-26, ADR-0058 §5).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("user_shortcut")
    .addColumn("user_id", "text", (column) =>
      column.notNull().references("authorized_user.id").onDelete("cascade"),
    )
    .addColumn("action", "text", (column) => column.notNull())
    .addColumn("keys", "text")
    .addColumn("updated_at", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("user_shortcut_pk", ["user_id", "action"])
    .modifyEnd(strictTable())
    .execute();
};

// Each user's preferences: animations, palette and light or dark (RF-CF-01, ADR-0031 §7).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("user_preference")
    .addColumn("user_id", "text", (column) =>
      column.primaryKey().references("authorized_user.id").onDelete("cascade"),
    )
    .addColumn("is_motion_on", "integer", (column) => column.notNull())
    .addColumn("palette", "text", (column) => column.notNull())
    .addColumn("color_mode", "text", (column) => column.notNull())
    .addColumn("updated_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};

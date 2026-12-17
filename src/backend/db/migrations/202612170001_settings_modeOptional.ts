// Configuración (RF-CF-01, ADR-0031 §7): the light or dark mode may be unset, so every device follows its own
// system until the user taps the sun and moon. The table was still empty everywhere, so it is made again
// (ADR-0021 §3: before production).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.dropTable("user_preference").execute();
  await db.schema
    .createTable("user_preference")
    .addColumn("user_id", "text", (column) =>
      column.primaryKey().references("authorized_user.id").onDelete("cascade"),
    )
    .addColumn("is_motion_on", "integer", (column) => column.notNull())
    .addColumn("palette", "text", (column) => column.notNull())
    .addColumn("color_mode", "text")
    .addColumn("updated_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};

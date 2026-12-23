// RF-CF-16 ADR-0049 §4: a public setting as the database keeps it (Privacidad's email, RF-US-13; the readers'
// requests project, RF-LP-02); null when not loaded. Read on each use: a change in Administración rules at once.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { PublicSettingId } from "@shared/admin/publicSettings";

export const publicSetting = async (db: Kysely<Database>, id: PublicSettingId): Promise<string | null> => {
  const row = await db.selectFrom("public_setting").select("value").where("id", "=", id).executeTakeFirst();
  return row?.value || null;
};

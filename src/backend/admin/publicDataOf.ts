// RF-CF-16 ADR-0049 §4: «Datos públicos» as Administración shows them; "" for one not loaded.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { publicSettings, type PublicSettingId } from "@shared/admin/publicSettings";
import type { PublicData } from "@shared/admin/types";

const ids = Object.keys(publicSettings) as PublicSettingId[];

export const publicDataOf = async (db: Kysely<Database>): Promise<PublicData> => {
  const rows = await db.selectFrom("public_setting").select(["id", "value"]).execute();
  const stored = new Map(rows.map(({ id, value }) => [id, value]));
  return Object.fromEntries(ids.map((id) => [id, stored.get(id) ?? ""])) as PublicData;
};

// RF-CF-16 ADR-0049 §4: «Datos públicos» saved for everyone from Administración, already checked by their rules (the
// email's, dueño/nombre). Each one sent is kept, also empty: env never fills it again. The last one to save wins.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import type { PublicSettingId } from "@shared/admin/publicSettings";
import type { PublicData, SavePublicData } from "@shared/admin/types";
import { publicDataOf } from "./publicDataOf";

export const savePublicData = async (c: Context<AppEnv>, changed: SavePublicData): Promise<PublicData> => {
  const updatedAt = c.var.clock().toISOString();
  await c.var.db.transaction().execute(async (trx) => {
    // Only the ones sent are keys: an optional one left out is absent, never undefined.
    for (const [id, value] of Object.entries(changed) as [PublicSettingId, string][]) {
      await trx
        .insertInto("public_setting")
        .values({ id, value, updated_at: updatedAt })
        .onConflict((conflict) => conflict.column("id").doUpdateSet({ value, updated_at: updatedAt }))
        .execute();
    }
  });
  return publicDataOf(c.var.db);
};

// At start (RF-CF-20, ADR-0048 §11.9 and §11.10): a restore from the terminal cannot tell anyone live, so the app,
// starting on the restored database, opens «Se restauró la copia…» for everyone with backups.manage and marks the
// row told, once: reading, marking and the notice go in one transaction (BEGIN IMMEDIATE), so two instances
// starting at once cannot both tell it.
import type { StartContext } from "@backend/app/featureModules";
import { openNotice } from "@backend/app/openNotice";

export const restoreNotices = async ({ db, clock }: StartContext): Promise<void> => {
  await db.transaction().execute(async (trx) => {
    const restores = await trx
      .selectFrom("backup_run")
      .select(["id", "file_name"])
      .where("operation", "=", "restore")
      .where("is_notified", "=", 0)
      .execute();
    for (const { id, file_name } of restores) {
      await trx.updateTable("backup_run").set({ is_notified: 1 }).where("id", "=", id).execute();
      await openNotice(trx, { kind: "backupRestored", params: { name: String(file_name) }, now: clock() });
    }
  });
};

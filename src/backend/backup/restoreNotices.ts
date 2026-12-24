// At start (RF-CF-20, ADR-0048 §11.9 and §11.10): a restore from the terminal cannot tell anyone live, so the app,
// starting on the restored database, opens «Se restauró la copia…» for everyone with backups.manage, with how many
// changes of roles and permissions it left as the copy has them (ADR-0048 §12), and marks the row told, once: reading, marking and the notice go in one transaction (BEGIN IMMEDIATE), so two instances
// starting at once cannot both tell it.
import type { StartContext } from "@backend/app/featureModules";
import { openNotice } from "@backend/app/openNotice";

export const restoreNotices = async ({ db, clock }: StartContext): Promise<void> => {
  await db.transaction().execute(async (trx) => {
    const restores = await trx
      .selectFrom("backup_run")
      .select(["id", "file_name", "reason_params"])
      .where("operation", "=", "restore")
      .where("is_notified", "=", 0)
      .execute();
    for (const { id, file_name, reason_params } of restores) {
      await trx.updateTable("backup_run").set({ is_notified: 1 }).where("id", "=", id).execute();
      const { changes } = JSON.parse(String(reason_params)) as { changes: number };
      const params = { name: String(file_name), changes };
      await openNotice(trx, { kind: "backupRestored", params, now: clock() });
    }
  });
};

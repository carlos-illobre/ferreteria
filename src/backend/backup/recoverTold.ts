// RF-CF-33, RF-CF-20, ADR-0048 §20 and §11.9: at the start after recovering a copy: on the recovered database, who did it goes in the
// activity log, whose record of asking for it stayed in the one that went aside; its notice, for everyone who sees
// the copies, is restoreNotices'. If the server did not start with it and went back, the database of before says so: a failed
// operation with its reason, and an anomaly.
import * as v from "valibot";
import { databaseOrder, type DatabaseOrder } from "@backend/db/databaseOrder";
import type { StartContext } from "@backend/app/featureModules";
import { newId } from "@backend/app/newId";
import { recordFailure } from "@backend/app/recordFailure";
import { databaseStorage } from "@backend/db/dialect";
import { sealEntry } from "@modules/audit/server/sealEntry";
import { emptyRun } from "./emptyRun";

const bySchema = v.object({
  // The copy.
  name: v.string(),
  userId: v.string(),
  device: v.nullable(v.string()),
  sessionRef: v.nullable(v.string()),
});

export type RecoveredBy = v.InferOutput<typeof bySchema>;

const logIt = async ({ db, clock }: StartContext, by: RecoveredBy): Promise<void> => {
  const now = clock();
  const row = {
    ...{ id: newId(now), at: now.toISOString(), user_id: by.userId, session_ref: by.sessionRef },
    ...{ device: by.device, ip: null, route: "POST /api/backup/recover/confirm", device_at: null },
    ...{ type: "backup.recovered", type_group: "Copias de seguridad", reasons: "[]" },
    ...{ outcome: "done", outcome_code: null, summary: null },
  };
  await sealEntry(db, { row, changes: [], targets: [] });
};

const tellWentBack = async (start: StartContext, by: RecoveredBy): Promise<void> => {
  const now = start.clock();
  const at = now.toISOString();
  await start.db
    .insertInto("backup_run")
    .values({
      ...emptyRun,
      ...{ id: newId(now), operation: "restore", copy_kind: null, status: "failed", busy: null },
      ...{ started_at: at, finished_at: at, file_name: by.name },
      ...{ reason: "recoverWentBack", reason_params: "{}", is_notified: 1 },
    })
    .execute();
  const error = new Error(`The server did not start with ${by.name}.`);
  await recordFailure(start, { where: "recuperar una copia", error });
};

const tellers: Partial<Record<DatabaseOrder["state"], typeof logIt>> = { trying: logIt, back: tellWentBack };

export const recoverTold = async (start: StartContext): Promise<void> => {
  const { file } = await databaseStorage(start.db);
  // A database in memory (the tests') has no folder.
  const order = file ? databaseOrder.read(file) : null;
  if (order) await tellers[order.state]?.(start, v.parse(bySchema, order.about));
};

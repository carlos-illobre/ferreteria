// «Hay cambios sin copiar» (RF-CF-13, ADR-0048 §11.10): the alert and its anomaly, once until a copy goes well, whoever
// notices it: a copy that failed (copyProblems) or the timer that cannot arm (timerFailure).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { GoodCopy } from "./lastGoodCopy";
import { reportBackupProblem } from "./reportBackupProblem";

const hourMs = 3_600_000;

const isAlerted = async (db: Kysely<Database>, since: string): Promise<boolean> =>
  (await db
    .selectFrom("backup_run")
    .select("id")
    .where("reason", "=", "uncopiedChanges")
    .where("started_at", ">", since)
    .executeTakeFirst()) !== undefined;

export const uncopiedAlert = async (
  db: Kysely<Database>,
  { last, alertHours, now }: { last: GoodCopy; alertHours: number; now: Date },
): Promise<void> => {
  const hours = Math.floor((now.getTime() - Date.parse(last.finishedAt)) / hourMs);
  if (hours < alertHours || (await isAlerted(db, last.finishedAt))) return;
  const data = { hours, alertHours, lastGoodAt: last.finishedAt };
  await reportBackupProblem(db, {
    reason: "uncopiedChanges",
    params: { hours },
    now,
    anomaly: async () => ({ type: "backupUncopied", data }),
  });
};

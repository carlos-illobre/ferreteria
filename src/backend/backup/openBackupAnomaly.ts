// Opens the anomaly of a problem of the copies (RF-CF-13, RF-AN-03, ADR-0048 §11.10), once per case. Never in
// preproduction, which has no copies of its own (RF-CF-23), and it never fails what found the problem: a copy that
// went well stays so, and one that failed ends all the same.
import type { Kysely } from "kysely";
import type { TypedAnomaly } from "@shared/anomalies/types";
import type { backupAnomalyKinds } from "@shared/backup/backupAnomalyKinds";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { Database } from "@backend/db/schema";
import { isWithoutCopies } from "./backupConfig";

export type BackupAnomaly = Extract<TypedAnomaly, { type: keyof typeof backupAnomalyKinds }> & {
  // The case, when several runs are the same one; otherwise, each run or alert is its own.
  key?: string;
};

export const openBackupAnomaly = async (
  db: Kysely<Database>,
  { anomaly, runId, now }: { anomaly: () => Promise<BackupAnomaly | null>; runId: string; now: Date },
): Promise<void> => {
  if (isWithoutCopies(process.env)) return;
  try {
    const found = await anomaly();
    if (!found) return;
    const about = { key: runId, subject: "Copias de seguridad", originId: null, userId: null, now };
    await openAnomaly(db, { ...about, ...found });
  } catch (error) {
    console.error("The anomaly of a backup problem could not be opened:", error);
  }
};

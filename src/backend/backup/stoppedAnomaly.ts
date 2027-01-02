// The anomaly of a copy or a restore test that stopped (RF-CF-13, ADR-0048 §11.10): Google cutting Drive is its own
// kind, whichever run found it. Without Drive connected every scheduled copy fails: one anomaly until a copy goes
// well, not one per copy.
import type { Kysely } from "kysely";
import type { stopReasons } from "@shared/backup/backupAnomalyKinds";
import type { Database } from "@backend/db/schema";
import { lastGoodCopy } from "./lastGoodCopy";
import type { BackupAnomaly } from "./openBackupAnomaly";
import type { RoomLack } from "./roomLack";

export type StopReason = (typeof stopReasons)[number] | "accessCut";

export interface StoppedRun {
  operation: "copy" | "test";
  startedAt: string;
  reason: StopReason;
  // What the disk lacked, when that was the reason.
  room?: RoomLack | null;
  // The Drive it stopped at, when there are several (RF-CF-31).
  slot?: number | undefined;
}

const copyStopped = async (
  db: Kysely<Database>,
  data: Omit<Extract<BackupAnomaly, { type: "backupCopyFailed" }>["data"], "lastGoodAt">,
): Promise<BackupAnomaly> => {
  const lastGoodAt = (await lastGoodCopy(db, new Date(data.startedAt)))?.finishedAt ?? null;
  const anomaly = { type: "backupCopyFailed" as const, data: { ...data, lastGoodAt } };
  return data.reason === "notConnected"
    ? { ...anomaly, key: `notConnected:${lastGoodAt ?? "never"}` }
    : anomaly;
};

export const stoppedAnomaly = async (
  db: Kysely<Database>,
  { operation, startedAt, reason, room = null, slot = 1 }: StoppedRun,
): Promise<BackupAnomaly> => {
  if (reason === "accessCut") return { type: "backupDriveCut", data: { drive: slot } };
  if (operation === "copy") return copyStopped(db, { startedAt, reason, room });
  return { type: "backupTestFailed", data: { isCopyBad: false, startedAt, reason, room } };
};

// RF-CF-31, ADR-0048 §16: in which Google Drive each copy is, or why it is not in one. In the first, backup_run says it, as
// before there could be several (the version before this one reads it); in the others, backup_drive_copy, which also keeps
// every reason.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { StopReason } from "./stoppedAnomaly";

export interface PlaceKey {
  runId: string;
  slot: number;
}

type Row = Omit<Database["backup_drive_copy"], "run_id" | "slot">;

const write = (db: Kysely<Database>, { runId, slot }: PlaceKey, row: Row): Promise<unknown> =>
  db
    .insertInto("backup_drive_copy")
    .values({ run_id: runId, slot, ...row })
    .onConflict((conflict) => conflict.columns(["run_id", "slot"]).doUpdateSet(row))
    .execute();

const nothing: Row = { drive_file_id: null, reason: null, trashed_at: null, missing_at: null };

export const placeCopy = async (db: Kysely<Database>, key: PlaceKey, fileId: string): Promise<void> => {
  if (key.slot !== 1) return void (await write(db, key, { ...nothing, drive_file_id: fileId }));
  await db
    .updateTable("backup_run")
    .set({ drive_file_id: fileId, trashed_at: null, missing_at: null })
    .where("id", "=", key.runId)
    .execute();
  await db.deleteFrom("backup_drive_copy").where("run_id", "=", key.runId).where("slot", "=", 1).execute();
};

export const missPlace = async (db: Kysely<Database>, key: PlaceKey, reason: StopReason): Promise<void> => {
  await write(db, key, { ...nothing, reason });
};

// It is no longer there: the retention took it out, or somebody else did.
export const leavePlace = async (
  db: Kysely<Database>,
  { runId, slot }: PlaceKey,
  left: { trashed_at: string } | { missing_at: string },
): Promise<void> => {
  if (slot === 1) await db.updateTable("backup_run").set(left).where("id", "=", runId).execute();
  else
    await db
      .updateTable("backup_drive_copy")
      .set(left)
      .where("run_id", "=", runId)
      .where("slot", "=", slot)
      .execute();
};

export interface MissedCopy {
  runId: string;
  slot: number;
  reason: string;
  startedAt: string;
}

// The copies that did not get to a Drive, the newest first.
export const missedCopies = (db: Kysely<Database>): Promise<MissedCopy[]> =>
  db
    .selectFrom("backup_drive_copy")
    .innerJoin("backup_run", "backup_run.id", "backup_drive_copy.run_id")
    .select(["run_id as runId", "slot", "backup_drive_copy.reason", "started_at as startedAt"])
    .where("backup_drive_copy.reason", "is not", null)
    .orderBy("started_at", "desc")
    .$narrowType<MissedCopy>()
    .execute();

// After each good copy, never after a failed one (RF-CF-10, ADR-0048 §7 and §9.5): the copies the retention does not
// keep go to Drive's trash, the .db.gz and its .json, never deleted (the trash keeps them 30 days, so a mistake of the
// app is undone from Drive). An annual, only once the days run vouch for the clock (daysFollow, S4 SRV-15). Only this app's and environment's copies, which backup_run records.
import type { Kysely } from "kysely";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { daysFollow } from "@backend/app/daysFollow";
import type { Database } from "@backend/db/schema";
import type { CopyRun } from "./copyRun";
import { copyNameOf } from "./driveCopies";
import type { DriveClient } from "./drive/driveClient";
import type { DriveFile } from "./drive/driveFile";
import { surplusOf, type KeptCopy } from "./retention";

export type KeptFile = KeptCopy & {
  fileName: string;
  driveFileId: string;
  sizeBytes: number;
  deletionNoticeAt: string | null;
};

// The good copies still in Drive, with the file each one is.
export const keptCopies = (db: Kysely<Database>): Promise<KeptFile[]> =>
  db
    .selectFrom("backup_run")
    .select([
      "id",
      "copy_kind as kind",
      "started_at as startedAt",
      "keep_count as keepCount",
      "keep_until as keepUntil",
      "file_name as fileName",
      "drive_file_id as driveFileId",
      "size_bytes as sizeBytes",
      "deletion_notice_at as deletionNoticeAt",
    ])
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .where("trashed_at", "is", null)
    .where("missing_at", "is", null)
    .where("drive_file_id", "is not", null)
    .$narrowType<KeptFile>()
    .execute();

const yearDays = 365;

interface Trimming {
  drive: DriveClient;
  listed: readonly DriveFile[];
  settings: BackupSettingValues;
}

export const trimCopies = async (run: CopyRun, { drive, listed, settings }: Trimming): Promise<void> => {
  const copies = await keptCopies(run.db);
  const clock = run.clock();
  const now = clock.toISOString();
  const isClockSure = (await daysFollow(run.db, clock, yearDays)) === "close";
  const surplus = surplusOf(copies, { settings, now, lastId: run.runId }).filter(
    ({ kind }) => kind !== "anual" || isClockSure,
  );
  for (const copy of surplus.filter(({ fileName }) => copyNameOf(run.target, fileName))) {
    await drive.trash(copy.driveFileId);
    const json = listed.find(({ name }) => name === copy.fileName.replace(/\.db\.gz$/, ".json"));
    if (json) await drive.trash(json.id);
    await run.db.updateTable("backup_run").set({ trashed_at: now }).where("id", "=", copy.id).execute();
  }
};

// The good copies still in Google Drive, each with the file it is, one by each Drive that has it (RF-CF-10, RF-CF-31,
// ADR-0048 §7 and §16).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { KeptCopy } from "./retention";

export type KeptFile = KeptCopy & {
  slot: number;
  fileName: string;
  driveFileId: string;
  // The full one it needs, by its name; null: it is a full one.
  baseName: string | null;
  sizeBytes: number;
  // Of its .db.gz, as this server sent it (or Drive's appProperties, when backup_run was rebuilt).
  sha256: string | null;
  deletionNoticeAt: string | null;
};

const goodCopies = (db: Kysely<Database>) =>
  db
    .selectFrom("backup_run")
    .select([
      "backup_run.id",
      "copy_kind as kind",
      "started_at as startedAt",
      "keep_count as keepCount",
      "keep_until as keepUntil",
      "file_name as fileName",
      "base_name as baseName",
      "size_bytes as sizeBytes",
      "sha256",
      "deletion_notice_at as deletionNoticeAt",
    ])
    .where("operation", "=", "copy")
    .where("status", "=", "done");

export const keptCopies = async (db: Kysely<Database>): Promise<KeptFile[]> => {
  const first = await goodCopies(db)
    .select("backup_run.drive_file_id as driveFileId")
    .where("backup_run.trashed_at", "is", null)
    .where("backup_run.missing_at", "is", null)
    .where("backup_run.drive_file_id", "is not", null)
    .$narrowType<Omit<KeptFile, "slot">>()
    .execute();
  const more = await goodCopies(db)
    .innerJoin("backup_drive_copy", "backup_drive_copy.run_id", "backup_run.id")
    .select(["slot", "backup_drive_copy.drive_file_id as driveFileId"])
    .where("backup_drive_copy.trashed_at", "is", null)
    .where("backup_drive_copy.missing_at", "is", null)
    .where("backup_drive_copy.drive_file_id", "is not", null)
    .orderBy("slot")
    .$narrowType<KeptFile>()
    .execute();
  return [...first.map((copy) => ({ ...copy, slot: 1 })), ...more];
};

// Each copy once, wherever it is.
export const eachCopy = (files: readonly KeptFile[]): KeptFile[] => [
  ...new Map([...files].reverse().map((file) => [file.id, file])).values(),
];

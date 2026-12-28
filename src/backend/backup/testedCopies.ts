// Which copies the restore test tries (RF-CF-18, ADR-0048 §10): the last good one and the oldest one kept (almost
// always the oldest annual), once when they are the same; and how a person reads which one failed: «La copia anual
// de 2027». The last one is never one dated ahead while there is another (latestDate, RNF-33).
import type { Kysely } from "kysely";
import { copyKindNames } from "@shared/backup/copyKindNames";
import type { BackupCopyKind } from "@shared/backup/types";
import { businessDay } from "@backend/app/businessDay";
import { shopClock } from "@backend/app/shopClock";
import type { Database } from "@backend/db/schema";
import { latestDate } from "./latestDate";

// A good copy always ended with its file in Drive (endRun).
export interface TestedCopy {
  id: string;
  fileName: string;
  driveFileId: string;
  copyKind: BackupCopyKind;
  startedAt: string;
  // Of its .db.gz, as this server sent it (or Drive's appProperties, when backup_run was rebuilt).
  sha256: string | null;
}

// A few dozen rows at most: the retention keeps them few (§7).
export const testedCopies = async (db: Kysely<Database>, now: Date): Promise<TestedCopy[]> => {
  const copies = await db
    .selectFrom("backup_run")
    .select([
      "id",
      "file_name as fileName",
      "drive_file_id as driveFileId",
      "copy_kind as copyKind",
      "started_at as startedAt",
      "sha256",
    ])
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .where("trashed_at", "is", null)
    .orderBy("started_at", "desc")
    .orderBy("id", "desc")
    .$narrowType<TestedCopy>()
    .execute();
  const last = copies.find(({ startedAt }) => startedAt <= latestDate(now)) ?? copies[0];
  return [...new Set([last, copies.at(-1)])].filter((copy) => copy !== undefined);
};

export const copyWords = ({ copyKind, startedAt }: TestedCopy): string => {
  const at = new Date(startedAt);
  const [year, month, day] = businessDay(at).split("-") as [string, string, string];
  if (copyKind === "anual") return `La copia anual de ${year}`;
  return `La copia ${copyKindNames[copyKind].one} del ${day}/${month}/${year} a las ${shopClock(at)}`;
};

// The last copy that went well (ADR-0048 §6 and §11.10): its snapshot's SHA-256 says «sin cambios», its size is the
// one a new copy is compared with, and when it ended says how long changes have gone uncopied.
// One dated ahead only when there is no other: the clock was ahead and is back, and later ones are newer (RNF-33).
import type { Kysely } from "kysely";
import type { BackupCopyKind } from "@shared/backup/types";
import type { Database } from "@backend/db/schema";
import { latestDate } from "./latestDate";

// A copy that went well always ended with all of these (endRun), but the kept ones of an older version or rebuilt from Drive.
export interface GoodCopy {
  id: string;
  kind: BackupCopyKind;
  startedAt: string;
  rawSha256: string;
  sha256: string | null;
  sizeBytes: number;
  // The full copy it needs; null: it is a full one (RF-CF-34).
  baseName: string | null;
  rawBytes: number | null;
  finishedAt: string;
  keepCount: number | null;
  keepUntil: string | null;
}

export const lastGoodCopy = async (db: Kysely<Database>, now: Date): Promise<GoodCopy | null> => {
  const row = await db
    .selectFrom("backup_run")
    .select([
      "id",
      "copy_kind as kind",
      "started_at as startedAt",
      "raw_sha256 as rawSha256",
      "sha256",
      "size_bytes as sizeBytes",
      "base_name as baseName",
      "raw_bytes as rawBytes",
      "finished_at as finishedAt",
      "keep_count as keepCount",
      "keep_until as keepUntil",
    ])
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .orderBy((eb) => eb("started_at", ">", latestDate(now)), "asc")
    .orderBy("started_at", "desc")
    .orderBy("id", "desc")
    .$narrowType<GoodCopy>()
    .executeTakeFirst();
  return row ?? null;
};

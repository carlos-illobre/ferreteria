// The last copy that went well (ADR-0048 §6 and §11.10): its snapshot's SHA-256 says «sin cambios», its size is the
// one a new copy is compared with, and when it ended says how long changes have gone uncopied.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

// A copy that went well always ended with all three (endRun).
export interface GoodCopy {
  rawSha256: string;
  sizeBytes: number;
  finishedAt: string;
}

export const lastGoodCopy = async (db: Kysely<Database>): Promise<GoodCopy | null> => {
  const row = await db
    .selectFrom("backup_run")
    .select(["raw_sha256 as rawSha256", "size_bytes as sizeBytes", "finished_at as finishedAt"])
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .orderBy("started_at", "desc")
    .orderBy("id", "desc")
    .$narrowType<GoodCopy>()
    .executeTakeFirst();
  return row ?? null;
};

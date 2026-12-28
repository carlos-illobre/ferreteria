// The last copy that went well (ADR-0048 §6 and §11.10): its snapshot's SHA-256 says «sin cambios», its size is the
// one a new copy is compared with, and when it ended says how long changes have gone uncopied.
// One dated ahead only when there is no other: the clock was ahead and is back, and later ones are newer (RNF-33).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { latestDate } from "./latestDate";

// A copy that went well always ended with all three (endRun).
export interface GoodCopy {
  rawSha256: string;
  sizeBytes: number;
  finishedAt: string;
}

export const lastGoodCopy = async (db: Kysely<Database>, now: Date): Promise<GoodCopy | null> => {
  const row = await db
    .selectFrom("backup_run")
    .select(["raw_sha256 as rawSha256", "size_bytes as sizeBytes", "finished_at as finishedAt"])
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .orderBy((eb) => eb("started_at", ">", latestDate(now)), "asc")
    .orderBy("started_at", "desc")
    .orderBy("id", "desc")
    .$narrowType<GoodCopy>()
    .executeTakeFirst();
  return row ?? null;
};

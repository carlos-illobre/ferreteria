// RF-GE-07, ADR-0026 §2: the photos of readings left unconfirmed for more than 7 days are deleted, at start and
// with each new document photo (no timer), without notice; their small record stays.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { deleteUnusedImages } from "@backend/app/deleteUnusedImages";

const keptMs = 7 * 24 * 60 * 60 * 1000;

export const deleteAbandoned = async (db: Kysely<Database>, filesDir: string, now: Date): Promise<void> => {
  const before = new Date(now.getTime() - keptMs).toISOString();
  const abandoned = await db
    .selectFrom("ai_reading")
    .select("file_hash")
    .where("file_hash", "is not", null)
    .where("created_at", "<", before)
    .$narrowType<{ file_hash: string }>()
    .execute();
  await db
    .updateTable("ai_reading")
    .set({ file_hash: null })
    .where("file_hash", "is not", null)
    .where("created_at", "<", before)
    .execute();
  for (const hash of new Set(abandoned.map((reading) => reading.file_hash)))
    await deleteUnusedImages(db, filesDir, [hash]);
};

// RF-GE-07, ADR-0026 §2: the photos of readings left unconfirmed for more than 7 days are deleted, at start and
// with each new document photo (no timer), without notice; their small record stays. So are the photos that waited
// as long to be an example (RF-GE-10), with their row; the kept examples stay. Not until the
// days run vouch for the clock (daysFollow, S4 SRV-15).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { daysFollow } from "@backend/app/daysFollow";
import { deleteUnusedImages } from "@backend/app/deleteUnusedImages";
import { dropExample } from "./dropExample";

const keptDays = 7;
const keptMs = keptDays * 24 * 60 * 60 * 1000;

const deleteWaitingExamples = async (db: Kysely<Database>, filesDir: string, before: string) => {
  const waiting = await db
    .selectFrom("ai_example")
    .select("id")
    .where("answer", "is", null)
    .where("created_at", "<", before)
    .execute();
  for (const { id } of waiting) await dropExample(db, filesDir, id);
};

export const deleteAbandoned = async (db: Kysely<Database>, filesDir: string, now: Date): Promise<void> => {
  if ((await daysFollow(db, now, keptDays)) !== "close") return;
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
  await deleteWaitingExamples(db, filesDir, before);
};

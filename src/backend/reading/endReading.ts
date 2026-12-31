// RF-GE-07, ADR-0026 §2, ADR-0024: a reading confirmed (by the feature's save action) or discarded (the user
// left the screen): its photo is deleted and only the small record stays, saying whether the employee
// corrected what was read; and its attempt, what the person did with it (RF-CF-29). Ending one already ended changes nothing (a retried action).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { deleteUnusedImages } from "@backend/app/deleteUnusedImages";

export interface EndedReading {
  readingId: string;
  isCorrected: boolean;
  // Left without saving it.
  isDiscarded?: boolean;
}

const endedOf = ({ isCorrected, isDiscarded }: EndedReading): "saved" | "corrected" | "discarded" => {
  if (isDiscarded) return "discarded";
  return isCorrected ? "corrected" : "saved";
};

export const endReading = async (
  db: Kysely<Database>,
  filesDir: string,
  ended: EndedReading,
): Promise<void> => {
  const { readingId, isCorrected } = ended;
  const reading = await db
    .selectFrom("ai_reading")
    .select("file_hash")
    .where("id", "=", readingId)
    .executeTakeFirst();
  if (!reading?.file_hash) return;
  await db
    .updateTable("ai_reading")
    .set({ file_hash: null, is_corrected: isCorrected ? 1 : 0 })
    .where("id", "=", readingId)
    .execute();
  await db
    .updateTable("ai_attempt")
    .set({ ended: endedOf(ended) })
    .where("id", "=", readingId)
    .execute();
  await deleteUnusedImages(db, filesDir, [reading.file_hash]);
};

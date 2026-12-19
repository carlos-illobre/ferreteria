// ADR-0026 §2–3, RNF-01: an image is deleted only once no row names it: files are named by their content, so a
// product's photo, a customer's logo, a capture of Sugerencias and a document photo waiting for its reading can be
// the same file. Every path that deletes an image (a replaced photo or logo, a reading ended or abandoned) asks here.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { deleteFile } from "./deleteFile";

const isUsed = async (db: Kysely<Database>, hash: string): Promise<boolean> => {
  const rows = await Promise.all([
    db.selectFrom("customer").select("id").where("logo_hash", "=", hash).executeTakeFirst(),
    db
      .selectFrom("product")
      .select("id")
      .where((eb) => eb.or([eb("photo_hash", "=", hash), eb("thumb_hash", "=", hash)]))
      .executeTakeFirst(),
    db.selectFrom("feedback_shot").select("report_id").where("file_hash", "=", hash).executeTakeFirst(),
    db.selectFrom("ai_reading").select("id").where("file_hash", "=", hash).executeTakeFirst(),
  ]);
  return rows.some((row) => row !== undefined);
};

export const deleteUnusedImages = async (
  db: Kysely<Database>,
  filesDir: string,
  hashes: (string | null)[],
): Promise<void> => {
  for (const hash of hashes)
    if (hash !== null && !(await isUsed(db, hash))) await deleteFile(filesDir, `${hash}.webp`);
};

// ADR-0026 §2: a document photo is deleted once no reading waiting to be confirmed uses it (the same photo
// read twice is one file, named by its hash).
import type { Kysely } from "kysely";
import { deleteFile } from "@backend/app/deleteFile";
import type { Database } from "@backend/db/schema";

export const forgetPhoto = async (db: Kysely<Database>, filesDir: string, hash: string): Promise<void> => {
  const waiting = await db
    .selectFrom("ai_reading")
    .select("id")
    .where("file_hash", "=", hash)
    .executeTakeFirst();
  if (!waiting) await deleteFile(filesDir, `${hash}.webp`);
};

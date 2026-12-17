// ADR-0026 §3: the images a row stopped showing (a product's photo and thumbnail, a customer's logo) are deleted,
// unless another product or customer shows the same file (files are named by their content).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { deleteFile } from "./deleteFile";

const isShown = async (db: Kysely<Database>, hash: string): Promise<boolean> => {
  const [customer, product] = await Promise.all([
    db.selectFrom("customer").select("id").where("logo_hash", "=", hash).executeTakeFirst(),
    db
      .selectFrom("product")
      .select("id")
      .where((eb) => eb.or([eb("photo_hash", "=", hash), eb("thumb_hash", "=", hash)]))
      .executeTakeFirst(),
  ]);
  return customer !== undefined || product !== undefined;
};

export const deleteUnusedImages = async (
  db: Kysely<Database>,
  filesDir: string,
  hashes: (string | null)[],
): Promise<void> => {
  for (const hash of hashes)
    if (hash !== null && !(await isShown(db, hash))) await deleteFile(filesDir, `${hash}.webp`);
};

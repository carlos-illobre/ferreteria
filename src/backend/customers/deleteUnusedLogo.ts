// CU-14, ADR-0026 §3: a logo replaced or taken out is deleted, unless another customer or a product shows the same
// file (files are named by their content).
import type { Kysely } from "kysely";
import { deleteFile } from "@backend/app/deleteFile";
import type { Database } from "@backend/db/schema";

export const deleteUnusedLogo = async (
  db: Kysely<Database>,
  filesDir: string,
  hash: string | null,
): Promise<void> => {
  if (hash === null) return;
  const [customer, product] = await Promise.all([
    db.selectFrom("customer").select("id").where("logo_hash", "=", hash).executeTakeFirst(),
    db
      .selectFrom("product")
      .select("id")
      .where((eb) => eb.or([eb("photo_hash", "=", hash), eb("thumb_hash", "=", hash)]))
      .executeTakeFirst(),
  ]);
  if (!customer && !product) await deleteFile(filesDir, `${hash}.webp`);
};

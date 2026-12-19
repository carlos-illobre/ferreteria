// ADR-0026 §2–3, RNF-01: the images given (a replaced photo or logo, the photo of a reading ended or abandoned, the
// unused uploads of the daily sweep) are deleted, except those some row still names (imagesInUse).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { deleteFile } from "./deleteFile";
import { imagesInUse } from "./imagesInUse";

export const deleteUnusedImages = async (
  db: Kysely<Database>,
  filesDir: string,
  hashes: (string | null)[],
): Promise<void> => {
  const named = hashes.filter((hash) => hash !== null);
  const used = await imagesInUse(db, named);
  for (const hash of named) if (!used.has(hash)) await deleteFile(filesDir, `${hash}.webp`);
};

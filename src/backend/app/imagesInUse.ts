// ADR-0026 §2–3, RNF-01: which of the given images some row names. Files are named by their content, so a product's
// photo or thumbnail, a customer's logo, a capture of Sugerencias and a document photo waiting for its reading can
// be the same file: an image is deleted only when none of them names it. In parts, to stay within SQLite's limit of
// bound values.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

const partSize = 500;

const usedIn = async (db: Kysely<Database>, part: string[]): Promise<(string | null)[]> => {
  const rows = await Promise.all([
    db.selectFrom("customer").select("logo_hash as hash").where("logo_hash", "in", part).execute(),
    db.selectFrom("product").select("photo_hash as hash").where("photo_hash", "in", part).execute(),
    db.selectFrom("product").select("thumb_hash as hash").where("thumb_hash", "in", part).execute(),
    db.selectFrom("feedback_shot").select("file_hash as hash").where("file_hash", "in", part).execute(),
    db.selectFrom("ai_reading").select("file_hash as hash").where("file_hash", "in", part).execute(),
  ]);
  return rows.flat().map(({ hash }) => hash);
};

export const imagesInUse = async (db: Kysely<Database>, hashes: string[]): Promise<Set<string | null>> => {
  const used = new Set<string | null>();
  for (let at = 0; at < hashes.length; at += partSize)
    for (const hash of await usedIn(db, hashes.slice(at, at + partSize))) used.add(hash);
  return used;
};

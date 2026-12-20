// ADR-0026 §6: a file on disk is known by the rows that name it (app/imagesInUse.ts, app/fileReaders.ts), so the
// table of files nothing ever read or wrote goes, with its index (ADR-0021 §3: before production).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.dropIndex("file_kind").execute();
  await db.schema.dropTable("file").execute();
};

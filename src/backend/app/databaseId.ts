// The database's identifier (ADR-0029 §4; S7 UI-3), sent with the catalog: a device that kept another one's rows
// downloads them all again. Each start renews it when the database is not the one of the last start: a new one, a
// backup restored (its table comes empty: backup/tableKinds) or any file put in its place, as going back a version
// and moving to another machine do. The same file keeps it, so a restart or a deploy makes nobody download again.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { Clock } from "./clock";
import { newId } from "./newId";

export const databaseId = async (db: Kysely<Database>): Promise<string> =>
  (await db.selectFrom("database_id").select("id").executeTakeFirstOrThrow()).id;

// fileRef: databaseFileRef of the file it was opened from.
export const renewDatabaseId = async (
  db: Kysely<Database>,
  { fileRef, clock }: { fileRef: string; clock: Clock },
): Promise<void> => {
  await db.transaction().execute(async (trx) => {
    const kept = await trx.selectFrom("database_id").select("file_ref").executeTakeFirst();
    if (kept?.file_ref === fileRef) return;
    await trx.deleteFrom("database_id").execute();
    await trx
      .insertInto("database_id")
      .values({ id: newId(clock()), file_ref: fileRef })
      .execute();
  });
};

// RF-CF-32, ADR-0048 §17: the copies made before the files could go are noted as needing none, so they do not stop the cleaning while they
// are kept: as this database made them itself, without the files' tables, no file went with them.
import { expect, it } from "vitest";
import type { Kysely } from "kysely";
import type { Database } from "../schema";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";

const id = "202701011200_backup_files";

const before = async (): Promise<Kysely<Database>> => {
  const db = openDatabase(":memory:");
  await migrate(db, Object.fromEntries(Object.entries(migrationFiles).filter(([name]) => name < id)));
  const run = {
    ...{ operation: "copy" as const, copy_kind: "anual" as const, busy: null, file_name: "a", size_bytes: 1 },
    ...{ finished_at: null, sha256: null, keep_count: 1, keep_until: null, deletion_notice_at: null },
    ...{ trashed_at: null, missing_at: null, reason: null, reason_params: null, is_notified: 1 as const },
  };
  const at = "2026-12-01T15:00:42.123Z";
  await db
    .insertInto("backup_run")
    .values([
      { ...run, id: "1", status: "done", started_at: at, drive_file_id: "a" },
      { ...run, id: "2", status: "done", started_at: "2026-12-02T15:00:00.000Z", drive_file_id: null },
    ])
    .execute();
  const place = { drive_file_id: "b", reason: null, trashed_at: null, missing_at: null };
  await db
    .insertInto("backup_drive_copy")
    .values({ ...place, run_id: "2", slot: 2 })
    .execute();
  return db;
};

it("RF-CF-32: each in the Google Drive it is in, by the minute of its name", async () => {
  const db = await before();
  await migrate(db, migrationFiles);
  expect(await db.selectFrom("backup_drive_noted").selectAll().orderBy("slot").execute()).toEqual([
    { slot: 1, copy_at: "2026-12-01T15:00:00.000Z" },
    { slot: 2, copy_at: "2026-12-02T15:00:00.000Z" },
  ]);
  await db.destroy();
});

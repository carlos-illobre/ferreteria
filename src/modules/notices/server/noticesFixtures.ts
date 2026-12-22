// The module's tests on their own (ADR-0056 §7): an in-memory SQLite database with only the module's migration, and
// an invented host (a notes app) with two kinds in two groups: a shared note, seen above «notes» by whoever may read
// notes, and a finished backup, seen above «settings» by whoever manages backups.
import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import { Migrator } from "kysely/migration";
import * as v from "valibot";
import { expect } from "vitest";
import { buildNoticeKinds } from "../shared/buildNoticeKinds";
import { declareNoticeKind } from "../shared/declareNoticeKind";
import type { NoticeViewer } from "../shared/types";
import type { NoticeSetup } from "./noticeSetup";
import type { NoticesMigration, NoticesTables } from "./tables";

const migrations = import.meta.glob<NoticesMigration>("../migrations/*.ts", { eager: true });

export const noteNoticeKinds = {
  noteShared: declareNoticeKind({
    permission: "notes.view",
    place: "notes",
    params: v.object({ title: v.pipe(v.string(), v.maxLength(40)) }),
    text: ({ title }) => `The note «${title}» was shared.`,
  }),
};

export const fixtureNoticeKinds = {
  backupDone: declareNoticeKind({
    permission: "backups.manage",
    place: "settings",
    params: v.object({ files: v.number() }),
    text: ({ files }) => `The backup copied ${files} files.`,
  }),
};

export const testKinds = buildNoticeKinds(noteNoticeKinds, fixtureNoticeKinds);

// Ids in the order they are made, so two notices left at the same instant still read newest first.
export const testSetup = (): NoticeSetup<typeof testKinds> => {
  let made = 0;
  return { kinds: testKinds, newId: () => `n${String(++made).padStart(3, "0")}` };
};

// The module's migration on its own, with SQLite's STRICT as the host's migrator passes it.
export const migrateNotices = async (db: Kysely<unknown>): Promise<void> => {
  const provider = {
    getMigrations: async () =>
      Object.fromEntries(
        Object.entries(migrations).map(([path, { up }]) => [
          path,
          { up: (to: Kysely<unknown>) => up(to, sql`strict`) },
        ]),
      ),
  };
  const { error } = await new Migrator({ db, provider }).migrateToLatest();
  expect(error).toBeUndefined();
};

export const noticesTestDb = async (): Promise<Kysely<NoticesTables>> => {
  const db = new Kysely<NoticesTables>({ dialect: new SqliteDialect({ database: new Sqlite(":memory:") }) });
  await migrateNotices(db as Kysely<unknown>);
  return db;
};

export const viewer = (...permissions: string[]): NoticeViewer => ({
  can: (permission) => permissions.includes(permission),
});

// A row stored directly, as another version of the host (or a broken write) could have left it.
export const storeRow = async (
  db: Kysely<NoticesTables>,
  row: NoticesTables["permission_notice"],
): Promise<void> => {
  await db.insertInto("permission_notice").values(row).execute();
};

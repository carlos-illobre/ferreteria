// The module's tests on their own: an in-memory SQLite database with only its migration, and an invented host that writes
// notes. A device closes its operations as the module's client does (sealedExample proves both sides understand each other).
import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import { Migrator } from "kysely/migration";
import { expect } from "vitest";
import type { Operation, QueueAnswer, SealedEntry } from "../shared/types";
import { deviceKeyOf } from "./deviceKeyOf";
import { ForReview } from "./forReview";
import { ownReasons } from "./ownReasons";
import { defaultOfflineLimits, type InReview, type OfflineSetup } from "./offlineSetup";
import { sealRaw } from "./sealRawFixtures";
import type { OfflineQueueMigration, OfflineQueueTables } from "./tables";
import { takeEntry } from "./takeEntry";

export interface HostTables extends OfflineQueueTables {
  note: { id: string; text: string; user_id: string; done_at: string; is_exact: number };
}

const migrations = import.meta.glob<OfflineQueueMigration>("../migrations/*.ts", { eager: true });

export const offlineTestDb = async (): Promise<Kysely<HostTables>> => {
  const db = new Kysely<HostTables>({ dialect: new SqliteDialect({ database: new Sqlite(":memory:") }) });
  const provider = {
    getMigrations: async () =>
      Object.fromEntries(
        Object.entries(migrations).map(([path, { up }]) => [
          path,
          { up: (to: Kysely<unknown>) => up(to, sql`strict`) },
        ]),
      ),
  };
  const { error } = await new Migrator({ db: db as Kysely<unknown>, provider }).migrateToLatest();
  expect(error).toBeUndefined();
  await sql`create table note (id text primary key, text text, user_id text, done_at text, is_exact integer)`.execute(
    db,
  );
  return db;
};

export const start = new Date("2026-12-28T12:00:00.000Z");
export const later = (minutes: number): Date => new Date(start.getTime() + minutes * 60_000);

export interface TestHost {
  db: Kysely<HostTables>;
  setup: OfflineSetup<HostTables>;
  reviews: InReview[];
  // The device of a sign-in: closes an operation, and sends it as its person (or as another's).
  device: (userId: string, signIn: string, now?: Date) => Promise<TestDevice>;
  notes: () => Promise<{ text: string; done_at: string }[]>;
}

export interface TestDevice {
  keyId: string;
  close: (position: number, operation: unknown) => SealedEntry;
  send: (entry: SealedEntry, now: Date, userId?: string) => Promise<QueueAnswer>;
}

// Texts the invented host answers in its own way: «stop» needs a person, «break» fails.
const noteReasons: OfflineSetup<HostTables>["kinds"][string]["reasons"] = async (_, { data }) =>
  (data as { text: string }).text === "stop" ? ["stopped"] : [];

const isTaken = async (trx: Kysely<HostTables>, id: string): Promise<boolean> =>
  Boolean(await trx.selectFrom("note").select("id").where("id", "=", id).executeTakeFirst());

const recordNote: OfflineSetup<HostTables>["kinds"][string]["record"] = async (trx, arrived) => {
  const { text } = arrived.data as { text: string };
  if (await isTaken(trx, arrived.id)) throw new ForReview([ownReasons.repeated]);
  await trx
    .insertInto("note")
    .values({
      ...{ id: arrived.id, text, user_id: arrived.userId },
      ...{ done_at: arrived.doneAt.toISOString(), is_exact: Number(arrived.isExact) },
    })
    .execute();
  if (text === "break") throw new Error("The server broke.");
  return { noted: text };
};

export const testHost = async (limits = defaultOfflineLimits): Promise<TestHost> => {
  const db = await offlineTestDb();
  const reviews: InReview[] = [];
  const setup: OfflineSetup<HostTables> = {
    kinds: { note: { versions: [1], reasons: noteReasons, record: recordNote } },
    onReview: async (_, review) => {
      reviews.push(review);
      return { waits: review.reasons };
    },
    isAccountGone: async () => false,
    newId: () => crypto.randomUUID(),
    limits,
  };
  return {
    ...{ db, setup, reviews },
    notes: () => db.selectFrom("note").select(["text", "done_at"]).orderBy("done_at").execute(),
    device: async (userId, signIn, now = start) => {
      const own = db as unknown as Kysely<OfflineQueueTables>;
      const given = await deviceKeyOf(own, { userId, signIn }, { now, id: `key-of-${signIn}` });
      return {
        keyId: given.id,
        close: (position, operation) =>
          sealRaw(given.secret, { keyId: given.id, position }, JSON.stringify(operation)),
        send: (entry, at, as = userId) => takeEntry(db, setup, { entry, userId: as, now: at }),
      };
    },
  };
};

export const note = (text: string, minutes: number, isSure = true): Operation => ({
  id: crypto.randomUUID(),
  kind: "note",
  version: 1,
  doneAt: { time: later(minutes).toISOString(), isSure, clock: later(minutes).toISOString() },
  data: { text },
});

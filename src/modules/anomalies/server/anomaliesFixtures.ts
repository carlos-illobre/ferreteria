// The module's tests on their own (ADR-0052 §7): an in-memory SQLite database with only the module's migrations, and
// an invented host (a library) with two kinds: «lateReturn», once per loan, for the desk; «syncFailed», counted, seen
// by whoever watches the errors and reviewed only with its own permission.
import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import { Migrator } from "kysely/migration";
import * as v from "valibot";
import { expect } from "vitest";
import { buildKinds } from "../shared/buildKinds";
import { declareKind } from "../shared/declareKind";
import { genericKinds } from "../shared/genericKinds";
import type { AnomalyViewer } from "../shared/types";
import { AnomalyError } from "./anomalyError";
import type { AnomalySetup } from "./anomalySetup";
import { defaultErrorLimits } from "./defaultErrorLimits";
import { openAnomaly } from "./openAnomaly";
import type { AnomalyMigration, AnomalyTables } from "./tables";

const migrations = import.meta.glob<AnomalyMigration>("../migrations/*.ts", { eager: true });

export const lateReturn = declareKind({
  id: "lateReturn",
  data: v.object({ book: v.string(), days: v.number() }),
  seeWith: "loans.view",
  reviewWith: "loans.resolve",
  title: "Late return",
  text: ({ book, days }) => `${book}, ${days} days late`,
  repeat: "once",
});

export const syncFailed = declareKind({
  id: "syncFailed",
  data: v.object({ service: v.string() }),
  seeWith: "ops.errors",
  reviewWith: "ops.review",
  title: "Sync failed",
  text: ({ service }) => `${service} did not answer`,
  repeat: "count",
});

let lastId = 0;

export const testSetup = (): AnomalySetup => ({
  kinds: buildKinds([lateReturn, syncFailed], []),
  suspiciousCodes: [],
  limits: defaultErrorLimits,
  newId: () => `a${String(++lastId).padStart(6, "0")}`,
  dayOf: (now) => now.toISOString().slice(0, 10),
});

// The same host with the module's generic kinds (errors with ops.errors, security with ops.security), two refusal
// codes its screens never cause and small limits: 4 reports per account and hour, 4 new screen errors a day
// and 2 of one account, 600 bytes, 30 writes of one case and 100 of one account an hour.
export const errorSetup = (): AnomalySetup => ({
  ...testSetup(),
  kinds: buildKinds(
    [lateReturn, syncFailed],
    genericKinds({ errors: "ops.errors", security: "ops.security" }),
  ),
  suspiciousCodes: ["no_permission", "invalid_body"],
  limits: {
    ...{
      reportsPerAccountHour: 4,
      newScreenErrorsPerDay: 4,
      newScreenErrorsPerAccountDay: 2,
      reportBytes: 600,
    },
    ...{ recordsPerCaseHour: 30, recordsPerAccountHour: 100 },
  },
});

// Whoever sees and reviews the generic kinds.
export const errorWatcher = (): AnomalyViewer => viewer("u8", ["ops.errors", "ops.security"]);

export const at = (time: string): Date => new Date(`2026-12-22T${time}:00.000Z`);

// The host's own refusal for a missing permission (the module never makes it).
export class HostRefusal extends Error {}

export const viewer = (userId: string, permissions: string[]): AnomalyViewer => ({
  userId,
  can: (permission) => permissions.includes(permission),
  require: (permission) => {
    if (!permissions.includes(permission)) throw new HostRefusal(permission);
  },
});

// non-portable: SQLite's STRICT, as the host's migrator passes it (PostgreSQL passes nothing).
export const migrateAnomalies = async (db: Kysely<AnomalyTables>): Promise<void> => {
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

export const emptyDb = (): Kysely<AnomalyTables> =>
  new Kysely<AnomalyTables>({ dialect: new SqliteDialect({ database: new Sqlite(":memory:") }) });

export const anomalyTestDb = async (): Promise<Kysely<AnomalyTables>> => {
  const db = emptyDb();
  await migrateAnomalies(db);
  return db;
};

// A late return of one book, by the desk's user.
export const openLate = (db: Kysely<AnomalyTables>, book: string, time = "10:00"): Promise<void> =>
  openAnomaly(db, testSetup(), {
    kind: lateReturn,
    key: book,
    data: { book, days: 3 },
    subject: book,
    originId: `loan-${book}`,
    userId: "u1",
    now: at(time),
  });

// The mail service failing, as a daily task finds it (no one did it).
export const openSync = (db: Kysely<AnomalyTables>, time = "10:00", service = "mail"): Promise<void> =>
  openAnomaly(db, testSetup(), {
    kind: syncFailed,
    key: service,
    data: { service },
    subject: service,
    originId: null,
    userId: null,
    now: at(time),
  });

// What an operation refused with: the module's status and code, or the host's refusal; fails when it did not refuse.
export const refusal = async (operation: Promise<unknown>): Promise<unknown> => {
  const error = await operation.catch((thrown: unknown) => thrown);
  if (error instanceof HostRefusal) return { host: error.message };
  expect(error).toBeInstanceOf(AnomalyError);
  const { status, code } = error as AnomalyError;
  return { status, code };
};

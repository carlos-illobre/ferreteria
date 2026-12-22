// The module's tests on their own (ADR-0054 §6): an in-memory SQLite database with only the module's migration, and
// an invented host (a notes app): who asks comes in a test header, its clock is settable, its file is a WebP photo,
// and its own refusal «ask_again» (like a confirmation the person must give) frees the key.
import Sqlite from "better-sqlite3";
import { Hono, type Context } from "hono";
import { Kysely, SqliteDialect, sql } from "kysely";
import { Migrator } from "kysely/migration";
import { expect } from "vitest";
import { GuardError } from "./guardError";
import type { RequestGuardEnv } from "./bodyLimit";
import type { IdempotencyTables, RequestGuardMigration } from "./tables";

const migrations = import.meta.glob<RequestGuardMigration>("../migrations/*.ts", { eager: true });

// The module's migration on its own, with SQLite's STRICT as the host's migrator passes it.
export const migrateGuard = async (db: Kysely<unknown>): Promise<void> => {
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

export const guardTestDb = async (): Promise<Kysely<IdempotencyTables>> => {
  const db = new Kysely<IdempotencyTables>({
    dialect: new SqliteDialect({ database: new Sqlite(":memory:") }),
  });
  await migrateGuard(db as Kysely<unknown>);
  return db;
};

// The invented host's own refusal, answered by its error handler like the module's.
export class HostRefusal extends Error {
  constructor(readonly code: string) {
    super("The host refused.");
  }
}

export const isAskAgain = (error: Error): boolean =>
  error instanceof HostRefusal && error.code === "ask_again";

// The host's error handler, as the module's answerError will answer: { code, message } with the status, 500 otherwise.
const answer = (error: Error, c: Context): Response => {
  if (error instanceof GuardError) return c.json({ code: error.code, message: error.message }, error.status);
  if (error instanceof HostRefusal) return c.json({ code: error.code, message: error.message }, 403);
  return c.json({ code: "server_failure", message: "Something failed." }, 500);
};

export const testHost = (): Hono<RequestGuardEnv> => new Hono<RequestGuardEnv>().onError(answer);

// Who asks in the invented host: the test header, as a session would say it.
export const userHeader = "X-Test-User";

// The server operations' tests on their own (ADR-0051 §9): an in-memory SQLite database with only the module's
// migrations, writes run in a transaction as the host runs them, and an invented host («Notas») with its people.
import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import { Migrator } from "kysely/migration";
import { expect } from "vitest";
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import { longProcess } from "../shared/modelFixtures";
import type { BpmnLimits } from "../shared/types";
import { writeBpmn } from "../shared/writeBpmn";
import { BpmnError } from "./bpmnError";
import type { BpmnWrite } from "./bpmnWrite";
import { createDiagram } from "./createDiagram";
import type { BpmnMigration, BpmnTables } from "./tables";

const migrations = import.meta.glob<BpmnMigration>(["../migrations/*.ts", "!**/*.test.ts"], { eager: true });

// non-portable: SQLite's STRICT, as the host's migrator passes it (PostgreSQL passes nothing).
const migrateBpmn = async (db: Kysely<unknown>): Promise<void> => {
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

export const bpmnTestDb = async (): Promise<Kysely<BpmnTables>> => {
  const db = new Kysely<unknown>({ dialect: new SqliteDialect({ database: new Sqlite(":memory:") }) });
  await migrateBpmn(db);
  return db as Kysely<BpmnTables>;
};

export interface TestWrite {
  limits?: Partial<BpmnLimits>;
  userId?: string;
  now?: string;
}

// Runs an operation that writes inside a transaction, as the host does: «user-ana» at noon with the default limits,
// unless the test says otherwise.
export const inWrite = <T>(
  db: Kysely<BpmnTables>,
  operation: (write: BpmnWrite) => Promise<T>,
  { limits = {}, userId = "user-ana", now = "2026-12-23T12:00:00.000Z" }: TestWrite = {},
): Promise<T> =>
  db
    .transaction()
    .execute((trx) =>
      operation({ db: trx, limits: { ...defaultBpmnLimits, ...limits }, exporter: "Notas", userId, now }),
    );

// What an operation refused with: its status and code; fails the test when it did not refuse.
export const refusal = async (operation: Promise<unknown>): Promise<{ status: number; code: string }> => {
  const error = await operation.catch((thrown: unknown) => thrown);
  expect(error).toBeInstanceOf(BpmnError);
  const { status, refusal: body } = error as BpmnError;
  return { status, code: body.code };
};

// Everything stored, to check that a refused write changed nothing.
export const storedRows = async (db: Kysely<BpmnTables>): Promise<unknown[]> => [
  await db.selectFrom("bpmn_diagram").selectAll().orderBy("id").execute(),
  await db.selectFrom("bpmn_diagram_version").selectAll().orderBy("diagram_id").orderBy("version").execute(),
];

// A diagram created by «user-ana», at version 1.
export const addDiagram = (db: Kysely<BpmnTables>, id: string, name = id): Promise<unknown> =>
  inWrite(db, (write) => createDiagram(write, { id, draft: { name, description: "" } }));

// A drawing of its own for each number: a process with that many tasks, as the editor writes it.
export const drawing = (tasks: number): string => writeBpmn(longProcess(tasks), "Notas");

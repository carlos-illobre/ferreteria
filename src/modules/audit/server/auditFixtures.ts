// The module's tests on their own (ADR-0050 §2): an in-memory SQLite database with the module's migrations and the
// invented host's tables (auditHostFixtures.ts), the module plugged in as a host would, and a bare Hono app.
import Sqlite from "better-sqlite3";
import { Hono, type Context, type Env } from "hono";
import { routePath } from "hono/route";
import { Kysely, SqliteDialect, sql, type Dialect } from "kysely";
import { Migrator } from "kysely/migration";
import { expect } from "vitest";
import { buildAuditCatalog } from "../shared/buildAuditCatalog";
import type { AuditSetup } from "./auditSetup";
import {
  createHostTables,
  Refusal,
  testAuditTypes,
  testTables,
  type HostTables,
  type TestDb,
} from "./auditHostFixtures";
import { createAudit, type AuditKit } from "./createAudit";
import type { AuditMigration, AuditTables } from "./tables";

const migrations = import.meta.glob<AuditMigration>("../migrations/*.ts", { eager: true });

const setupOf = (db: () => TestDb, strict: boolean): AuditSetup<Env> => {
  let ids = 0;
  return {
    catalog: buildAuditCatalog(testAuditTypes),
    tables: testTables,
    dbOf: db,
    whoOf: (c) => c.req.header("user") ?? null,
    whereOf: (c) => ({
      device: c.req.header("device") ?? null,
      sessionRef: "session-ref-1",
      ip: "addr-1",
      route: `${c.req.method} ${routePath(c, -1)}`,
      deviceAt: c.req.header("acted-at") ?? null,
    }),
    reasonsOf: async () => (permissions) =>
      permissions.map((permission) => ({ permission, name: permission, grantedBy: [], confirmation: null })),
    skip: (_c, { status }) => status === 401,
    isTooMany: async () => false,
    onUnwritten: async (_c, { error }) => {
      throw error;
    },
    onWritten: () => undefined,
    now: () => "2026-12-22T12:00:00.000Z",
    newId: () => `entry-${++ids}`,
    strict,
  };
};

const migrate = async (db: TestDb): Promise<void> => {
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
  await createHostTables(db);
};

export interface AuditTestHost {
  kit: AuditKit<Env>;
  db: TestDb;
}

// The host answers its refusals { code, message } with their status, and anything else as a 500.
const answerError = (error: Error, c: Context): Response =>
  error instanceof Refusal
    ? c.json({ code: error.code, message: error.message }, error.status)
    : c.json({ code: "server_error", message: error.message }, 500);

// dialect: a stand-in for the host's, to test the driver around it; strict false is the real server.
export const auditTestHost = async ({
  strict = true,
  dialect = undefined as Dialect | undefined,
  ...changed
}: { strict?: boolean; dialect?: Dialect | undefined } & Partial<
  AuditSetup<Env>
> = {}): Promise<AuditTestHost> => {
  const opened: { db?: TestDb } = {};
  const kit = createAudit({ ...setupOf(() => opened.db as TestDb, strict), ...changed });
  const inner = dialect ?? new SqliteDialect({ database: new Sqlite(":memory:") });
  const db = new Kysely<AuditTables & HostTables>({ dialect: kit.auditedDialect(inner) });
  opened.db = db;
  await migrate(db);
  return { kit, db };
};

export interface Act {
  type?: string;
  edits?: string[];
  // Who asks (none: no header) and the other headers of the request.
  user?: string | null;
  headers?: Record<string, string>;
}

let routes = 0;

// One action of the invented host: a new POST route with audit(type, { edits }) and then work, asked once.
export const act = async (
  { kit }: AuditTestHost,
  work: (c: Context) => Promise<unknown>,
  given: Act = {},
): Promise<number> => {
  const { type, edits, user, headers } = {
    type: "notes.saved",
    edits: ["note"],
    user: "user-1",
    headers: {},
    ...given,
  };
  const path = `/act/${++routes}`;
  const app = new Hono().onError(answerError);
  app.post(path, kit.audit(type, { edits }), async (c) => {
    const answer = await work(c);
    return answer instanceof Response ? answer : c.json({ done: true });
  });
  const response = await app.request(path, {
    method: "POST",
    headers: { ...headers, ...(user === null ? {} : { user }) },
  });
  return response.status;
};

export interface WrittenEntry extends Omit<AuditTables["audit_entry"], "reasons" | "summary"> {
  reasons: unknown;
  summary: unknown;
  changes: { table: string; key: unknown; kind: string; fields: unknown }[];
  targets: { kind: string; id: string; name: string | null }[];
}

// The entries as written, oldest first, with their JSON read back.
export const writtenEntries = async (db: TestDb): Promise<WrittenEntry[]> => {
  const entries = await db.selectFrom("audit_entry").selectAll().orderBy("seq").execute();
  const changes = await db.selectFrom("audit_change").selectAll().orderBy("position").execute();
  const targets = await db.selectFrom("audit_target").selectAll().execute();
  return entries.map((entry) => ({
    ...entry,
    reasons: JSON.parse(entry.reasons) as unknown,
    summary: entry.summary === null ? null : (JSON.parse(entry.summary) as unknown),
    changes: changes
      .filter(({ entry_id }) => entry_id === entry.id)
      .map(({ table_name, record_key, kind, fields }) => ({
        table: table_name,
        key: JSON.parse(record_key) as unknown,
        kind,
        fields: JSON.parse(fields) as unknown,
      })),
    targets: targets
      .filter(({ entry_id }) => entry_id === entry.id)
      .map(({ kind, target_id, name_then }) => ({ kind, id: target_id, name: name_then })),
  }));
};

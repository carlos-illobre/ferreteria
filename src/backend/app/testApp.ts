// The backend test harness (ADR-0046): the real server on an in-memory SQLite with every migration, a fixed
// clock and request() signed in as a made-up user who may do everything (both fixed roles and every permission of the
// business, ADR-0047 §6), with the headers the client always sends, arriving as through the web server's socket.
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Hono } from "hono";
import type { Kysely } from "kysely";
import { databaseBytes, openDatabase } from "@backend/db/dialect";
import { commonRoles } from "@backend/db/seed/commonRoles";
import { migrate } from "@backend/db/migrate";
import { migrationFiles } from "@backend/db/migrationFiles";
import type { Database } from "@backend/db/schema";
import { apiVersion } from "@shared/api-version";
import type { AppEnv } from "./appEnv";
import { renewDatabaseId } from "./databaseId";
import { featureModules, type FeatureModules } from "./featureModules";
import { apiVersionHeader, idempotencyKeyHeader } from "@modules/request-guard/shared/protocol";
import { hashToken } from "@modules/signin/server/hashToken";
import { startMetrics } from "./metrics";
import { newId } from "./newId";
import { createServer } from "./server";
import { sessionCookie } from "@modules/signin/server/cookies";
import { tempFolder } from "./tempFolder";

export interface TestApp {
  app: Hono<AppEnv>;
  db: Kysely<Database>;
  userId: string;
  // A new empty folder for the stored files, alone in its own temporary data folder: the secrets beside it
  // (secretsDirOf) are this app's only, never another test's.
  filesDir: string;
  // Moves the fixed clock (an ISO instant).
  setNow: (instant: string) => void;
  // Signed in, same Origin, current API version and a new Idempotency-Key; init overrides them, and an empty
  // header value leaves that header out.
  request: (path: string, init?: RequestInit) => Promise<Response>;
}

export interface TestAppOptions extends Partial<FeatureModules> {
  staticDir?: string;
  hosts?: readonly string[];
  // A file for its database, as on a server; without one, in memory.
  dbFile?: string;
}

// Wednesday 16 Dec 2026, 12:00 in Argentina.
const testNow = "2026-12-16T15:00:00.000Z";
const testToken = "made-up-session-token";
// The cookie request() sends by default, for a test that writes its own Cookie header.
export const testSessionCookie = `${sessionCookie}=${testToken}`;

const signIn = async (db: Kysely<Database>, now: string): Promise<string> => {
  const userId = newId(new Date(now));
  await db
    .insertInto("authorized_user")
    .values({ id: userId, email: "user@example.com", created_at: now })
    .execute();
  const until = "2026-12-23T15:00:00.000Z";
  await db
    .insertInto("session")
    .values({
      token_hash: hashToken(testToken),
      ref: newId(new Date(now)),
      user_id: userId,
      device: "computer",
      expires_at: until,
      unlocked_until: until,
      created_at: now,
      confirmed_until: null,
      confirmed_with: null,
    })
    .execute();
  await commonRoles(db, now, { everything: [userId], counter: [] });
  return userId;
};

const defaultHeaders = (init: RequestInit): Headers => {
  const headers = new Headers(init.headers);
  const defaults: [string, string][] = [
    ["Cookie", testSessionCookie],
    ["Origin", "http://localhost"],
    [apiVersionHeader, String(apiVersion)],
    [idempotencyKeyHeader, crypto.randomUUID()],
  ];
  for (const [name, value] of defaults) if (!headers.has(name)) headers.set(name, value);
  const removed = [...headers].filter(([, value]) => value === "").map(([name]) => name);
  for (const name of removed) headers.delete(name);
  return headers;
};

// Every migration once per test file; each app opens a copy of that database. Migrating takes about 15 ms and a
// copy under 1 ms, and a test may open dozens of apps (fileRoutes: one per route), which under a loaded machine
// went past its time.
let migrated: Promise<Buffer> | undefined;
const migratedBytes = (): Promise<Buffer> =>
  (migrated ??= (async () => {
    const db = openDatabase(":memory:");
    await migrate(db, migrationFiles);
    const bytes = await databaseBytes(db);
    await db.destroy();
    return bytes;
  })());

const fileDatabase = async (file: string): Promise<Kysely<Database>> => {
  writeFileSync(file, await migratedBytes());
  return openDatabase(file);
};

export const testApp = async (options: TestAppOptions = {}): Promise<TestApp> => {
  const { dbFile } = options;
  const db = dbFile ? await fileDatabase(dbFile) : openDatabase(await migratedBytes());
  let now = testNow;
  const userId = await signIn(db, now);
  const modules: FeatureModules = {
    routes: { ...featureModules.routes, ...options.routes },
    publicRoutes: { ...featureModules.publicRoutes, ...options.publicRoutes },
    onStart: featureModules.onStart,
  };
  const staticDir = options.staticDir ?? tmpdir();
  const filesDir = join(tempFolder(), "files");
  mkdirSync(filesDir);
  const clock = (): Date => new Date(now);
  // As startServer does; in memory there is no file.
  await renewDatabaseId(db, { fileRef: "", clock });
  const metrics = await startMetrics({ db, clock });
  const hosts = options.hosts ?? [];
  const app = createServer({ db, clock, version: "test", staticDir, hosts, filesDir, modules, metrics });
  return {
    app,
    db,
    userId,
    filesDir,
    setNow: (instant) => (now = instant),
    // As in production: through the web server's socket, so X-Forwarded-For is the client's address.
    request: async (path, init = {}) =>
      app.request(path, { ...init, headers: defaultHeaders(init) }, { peer: { via: "socket" } }),
  };
};

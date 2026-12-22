// The module's tests on their own (ADR-0053 §1, ADR-0046): an in-memory SQLite database with only the module's
// migrations, an invented host (its accounts in a Map, a settable clock, its day ending at 23:59 UTC; a vi.fn for what
// no session operation asks for) with a new createSignin per test, and routes that mount the operations: a made-up
// way in (POST /enter) and who asks without refusing (GET /who), then the session check, who asks (GET /me) and
// «Salir» (POST /out).
import Sqlite from "better-sqlite3";
import { Hono } from "hono";
import { Kysely, SqliteDialect, sql } from "kysely";
import { Migrator } from "kysely/migration";
import { expect, vi } from "vitest";
import type { Device } from "../shared/types";
import { createSignin, type Signin } from "./createSignin";
import { defaultSigninLimits } from "./defaultSigninLimits";
import type { SigninError } from "./signinError";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import type { SigninMigration, SigninTables } from "./tables";

const migrations = import.meta.glob<SigninMigration>(["../migrations/*.ts", "!**/*.test.ts"], {
  eager: true,
});

// non-portable: SQLite's STRICT, as the host's migrator passes it (PostgreSQL passes nothing).
export const signinTestDb = async (): Promise<Kysely<SigninTables>> => {
  const db = new Kysely<SigninTables>({ dialect: new SqliteDialect({ database: new Sqlite(":memory:") }) });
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
  return db;
};

export interface TestHost {
  app: Hono<SigninEnv>;
  db: Kysely<SigninTables>;
  signin: Signin<SigninEnv>;
  accounts: Map<string, { email: string; isRemoved: boolean }>;
  // Who the host heard was seen, and which sessions ended, in order.
  seen: string[];
  ended: { userId: string; tokenHash: string }[];
  setNow: (instant: string) => void;
  // Signs in through the made-up way in; the cookie it got.
  enter: (userId: string, device: Device, cookie?: string) => Promise<{ cookie: string; response: Response }>;
  // A request with that cookie.
  send: (path: string, cookie: string, method?: "GET" | "POST") => Promise<Response>;
}

// Wednesday 16 Dec 2026, 15:00 UTC.
export const hostNow = "2026-12-16T15:00:00.000Z";

const routesOf = (signin: Signin<SigninEnv>): Hono<SigninEnv> =>
  new Hono<SigninEnv>()
    // Every refusal of these routes is the module's.
    .onError((error, c) => {
      const { code, message, status } = error as SigninError;
      return c.json({ code, message }, status);
    })
    .post("/enter", async (c) => {
      const { userId, device } = await c.req.json<{ userId: string; device: Device }>();
      await signin.startSession(c, { userId, device });
      return c.json({});
    })
    .get("/who", async (c) => c.json((await signin.findSession(c)) ?? null))
    .use(signin.sessionCheck)
    .get("/me", (c) => c.json(c.var.session))
    .post("/out", async (c) => c.json(await signin.signOut(c)));

const cookieOf = (response: Response): string =>
  String(response.headers.getSetCookie()[0]).replace(/;.*/, "");

export const testHost = async (): Promise<TestHost> => {
  const db = await signinTestDb();
  let now = hostNow;
  let ids = 0;
  const accounts = new Map([["u1", { email: "usuario1@ejemplo.com", isRemoved: false }]]);
  const seen: string[] = [];
  const ended: TestHost["ended"] = [];
  const setup: SigninSetup<SigninEnv> = {
    dbOf: () => db,
    clockOf: () => new Date(now),
    newId: () => `ref-${++ids}`,
    accounts: {
      ofGoogle: vi.fn(),
      ofUser: async (_, userId) => accounts.get(userId),
      onSeen: async (_, userId) => void seen.push(userId),
    },
    clientIpOf: vi.fn(),
    dayEndOf: (at) => new Date(`${at.toISOString().slice(0, 10)}T23:59:59.999Z`),
    timeTextOf: vi.fn(),
    googleClientOf: vi.fn(),
    paths: { signIn: "/", googleCallback: "/google/callback" },
    siteName: "Notas",
    onSessionEnded: (_, session) => void ended.push(session),
    limits: defaultSigninLimits,
  };
  const signin = createSignin(setup);
  const app = routesOf(signin);
  const send: TestHost["send"] = async (path, cookie, method = "GET") =>
    app.request(path, { method, headers: { Cookie: cookie } });
  const enter: TestHost["enter"] = async (userId, device, cookie = "") => {
    const body = JSON.stringify({ userId, device });
    const response = await app.request("/enter", { method: "POST", body, headers: { Cookie: cookie } });
    return { cookie: cookieOf(response), response };
  };
  return { app, db, signin, accounts, seen, ended, setNow: (instant) => (now = instant), enter, send };
};

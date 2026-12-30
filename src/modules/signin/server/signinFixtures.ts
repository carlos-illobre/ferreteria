// The module's tests on their own (ADR-0053 §1, ADR-0046): an in-memory SQLite database with only the module's
// migrations, an invented host (its accounts in a Map, which Google finds by email; a settable clock, its day ending
// at 23:59 UTC and its time told as UTC «15:00», the client's IP from X-Forwarded-For, a made-up Google client) with a
// new createSignin per test, and routes that mount the operations: a made-up way in (POST /enter), who asks without
// refusing (GET /who), the fingerprint of the day (POST /fingerprint/options, /fingerprint/unlock), Google (GET
// /google, /google/callback) and the computer's code (POST /qr/new, wait, read, options, approve, confirm, refuse,
// enter), then the
// session check, who asks (GET /me), registering the fingerprint (POST /fingerprint/new, /fingerprint/save),
// confirming (POST /confirm/code, /confirm/options, /confirm/fingerprint) and «Salir» (POST /out). Once each
// request ends, the host notes the session its context names (actedBy), as an audit reads it.
import Sqlite from "better-sqlite3";
import { Hono } from "hono";
import { Kysely, SqliteDialect, sql } from "kysely";
import { Migrator } from "kysely/migration";
import { expect } from "vitest";
import type { Device } from "../shared/types";
import { createSignin, type Signin } from "./createSignin";
import { defaultSigninLimits } from "./defaultSigninLimits";
import { madeUpGoogleClient, type GoogleBrowser } from "./googleFixtures";
import type { SignedInSession, SigninEnv, SigninSetup } from "./signinSetup";
import type { SigninMigration, SigninTables } from "./tables";
import { testHostBase } from "./testHostBase";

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
  // Who the host heard was seen, who came from Google, and which sessions ended, in order.
  seen: string[];
  fromGoogle: { email: string; name: string | null }[];
  ended: { userId: string; tokenHash: string }[];
  actedBy: (SignedInSession | null)[]; // each request's c.var.session once it ended (null: none)
  setNow: (instant: string) => void;
  // Signs in through the made-up way in; the cookie it got.
  enter: (userId: string, device: Device, cookie?: string) => Promise<{ cookie: string; response: Response }>;
  // A request with that cookie.
  send: (path: string, cookie: string, method?: "GET" | "POST") => Promise<Response>;
  // A POST with that cookie and body, from that IP (192.0.2.1 unless told).
  post: (
    path: string,
    { cookie, body, ip }: { cookie: string; body?: unknown; ip?: string },
  ) => Promise<Response>;
}

// Wednesday 16 Dec 2026, 15:00 UTC.
export const hostNow = "2026-12-16T15:00:00.000Z";

// The computer's code, without session: the host validates the bodies, these routes pass them as they come.
const codeRoutesOf = (signin: Signin<SigninEnv>): Hono<SigninEnv> =>
  new Hono<SigninEnv>()
    .post("/new", async (c) => c.json(await signin.newComputerCode(c)))
    .post("/wait", async (c) => c.json(await signin.waitComputerCode(c, await c.req.json())))
    .post("/read", async (c) =>
      c.json(await signin.readComputerCode(c, (await c.req.json<{ code: string }>()).code)),
    )
    .post("/options", async (c) =>
      c.json(await signin.computerCodeOptions(c, (await c.req.json<{ code: string }>()).code)),
    )
    .post("/approve", async (c) => c.json(await signin.approveComputerCode(c, await c.req.json())))
    .post("/confirm", async (c) => c.json(await signin.approveConfirmCode(c, await c.req.json())))
    .post("/connect", async (c) => c.json(await signin.approveConnectCode(c, await c.req.json())))
    .post("/refuse", async (c) =>
      c.json(await signin.refuseConfirmCode(c, (await c.req.json<{ code: string }>()).code)),
    )
    .post("/enter", async (c) =>
      c.json(await signin.enterComputer(c, (await c.req.json<{ secret: string }>()).secret)),
    );

const routesOf = (signin: Signin<SigninEnv>, actedBy: TestHost["actedBy"]): Hono<SigninEnv> =>
  testHostBase(actedBy)
    .post("/enter", async (c) => {
      const { userId, device } = await c.req.json<{ userId: string; device: Device }>();
      await signin.startSession(c, { userId, device });
      return c.json({});
    })
    .get("/who", async (c) => c.json((await signin.findSession(c)) ?? null))
    .post("/fingerprint/options", async (c) => c.json(await signin.unlockOptions(c)))
    .post("/fingerprint/unlock", async (c) => c.json(await signin.unlockSession(c, await c.req.json())))
    .get("/google", (c) => signin.startGoogle(c))
    .get("/google/callback", (c) => signin.finishGoogle(c))
    .route("/qr", codeRoutesOf(signin))
    .use(signin.sessionCheck)
    .get("/me", (c) => c.json(c.var.session))
    .post("/fingerprint/new", async (c) => c.json(await signin.fingerprintOptions(c)))
    .post("/fingerprint/save", async (c) => c.json(await signin.saveFingerprint(c, await c.req.json())))
    .post("/connect/code", async (c) => c.json(await signin.newConnectCode(c)))
    .post("/confirm/code", async (c) => c.json(await signin.newConfirmCode(c)))
    .post("/confirm/options", async (c) => c.json(await signin.confirmOptions(c)))
    .post("/confirm/fingerprint", async (c) =>
      c.json(await signin.confirmByFingerprint(c, await c.req.json())),
    )
    .post("/out", async (c) => c.json(await signin.signOut(c, c.req.query("ref"))));

const cookieOf = (response: Response): string =>
  String(response.headers.getSetCookie()[0]).replace(/;.*/, "");

// The made-up way in, and requests with a cookie.
const requestsOf = (app: Hono<SigninEnv>): Pick<TestHost, "enter" | "send" | "post"> => ({
  send: async (path, cookie, method = "GET") => app.request(path, { method, headers: { Cookie: cookie } }),
  enter: async (userId, device, cookie = "") => {
    const body = JSON.stringify({ userId, device });
    const response = await app.request("/enter", { method: "POST", body, headers: { Cookie: cookie } });
    return { cookie: cookieOf(response), response };
  },
  post: async (path, { cookie, body = {}, ip = "192.0.2.1" }) =>
    app.request(path, {
      method: "POST",
      body: JSON.stringify(body),
      headers: { Cookie: cookie, "X-Forwarded-For": ip },
    }),
});

// The id of the host's active account with that email.
const accountWith = (accounts: TestHost["accounts"], email: string): string | undefined =>
  [...accounts].find(([, account]) => account.email === email && !account.isRemoved)?.[0];

// Without the Google client, as a host that has not configured it.
export const testHost = async ({ hasGoogleClient = true } = {}): Promise<TestHost> => {
  const db = await signinTestDb();
  let now = hostNow;
  let ids = 0;
  const accounts = new Map([["u1", { email: "usuario1@ejemplo.com", isRemoved: false }]]);
  const seen: string[] = [];
  const fromGoogle: TestHost["fromGoogle"] = [];
  const ended: TestHost["ended"] = [];
  const actedBy: TestHost["actedBy"] = [];
  const setup: SigninSetup<SigninEnv> = {
    dbOf: () => db,
    clockOf: () => new Date(now),
    elapsedMsOf: () => Date.parse(now),
    newId: () => `ref-${++ids}`,
    accounts: {
      ofGoogle: async (_, google) => {
        fromGoogle.push(google);
        return accountWith(accounts, google.email);
      },
      ofUser: async (_, userId) => accounts.get(userId),
      onSeen: async (_, userId) => void seen.push(userId),
    },
    // Every request that counts attempts goes through post(), which names its IP.
    clientIpOf: (c) => String(c.req.header("X-Forwarded-For")),
    dayEndOf: (at) => new Date(`${at.toISOString().slice(0, 10)}T23:59:59.999Z`),
    timeTextOf: (at) => at.toISOString().slice(11, 16),
    googleClientOf: () => (hasGoogleClient ? madeUpGoogleClient : undefined),
    paths: { signIn: "/", googleCallback: "/google/callback" },
    siteName: "Notas",
    onSessionEnded: (_, session) => void ended.push(session),
    limits: defaultSigninLimits,
  };
  const signin = createSignin(setup);
  const app = routesOf(signin, actedBy);
  const setNow = (instant: string): void => void (now = instant);
  return { app, db, signin, accounts, seen, fromGoogle, ended, actedBy, setNow, ...requestsOf(app) };
};

// The host's browser for googleFixtures.
export const hostBrowser = ({ app }: TestHost): GoogleBrowser => ({
  request: (path, init) => app.request(path, init),
  paths: { start: "/google", callback: "/google/callback" },
});

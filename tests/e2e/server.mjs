// The end-to-end tests' server (ADR-0046, plan B8): the real backend, built frontend included, on a new database
// with the invented data of db/seed, a fixed clock and one session of the first invented user, so the browser
// enters with its cookie. Nothing of this reaches the server's code: no test routes.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { createServer } from "vite";

const { E2E_NOW, E2E_TOKEN, E2E_PHONE_TOKEN, E2E_BARE_PHONE_TOKEN, E2E_PORT } = process.env;
const { E2E_REMOVED_TOKEN, E2E_REMOVED_PHONE_TOKEN, E2E_EXPIRED_TOKEN } = process.env;
const { E2E_NO_ROLES_TOKEN, E2E_NO_ROLES_EMAIL } = process.env;
const now = new Date(E2E_NOW);
const weekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
const monthLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
const dayEnd = new Date(`${now.toISOString().slice(0, 10)}T23:59:59.999-03:00`).toISOString();
const minuteAgo = new Date(now.getTime() - 60 * 1000).toISOString();

// The backend's modules as `pnpm dev:full` loads them (their globs and aliases need Vite).
const vite = await createServer({
  configFile: "vite.backend.config.ts",
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, entries: [] },
});
const load = (path) => vite.ssrLoadModule(path);

const dbFile = join(mkdtempSync(join(tmpdir(), "ferrebress-e2e-")), "ferrebress.db");
const { seedFile } = await load("/src/backend/db/seed/seedFile.ts");
await seedFile(dbFile, now);

// ADR-0031 §2: the sessions as the sign-in leaves them (only the token's hash), for the first invented user: on the
// computer, and on the phone unlocked until 23:59 of the day in Argentina (RF-US-09); the second invented user's
// phone, the same way, with no fingerprint ever (RF-US-02: it registers one from the notice); the third user's
// computer and phone, whose account a test takes away (RF-US-31); a computer session of the first user that
// expired a minute ago; and the computer of an account authorized without roles (RF-US-23), which only its test uses.
const { openDatabase } = await load("/src/backend/db/dialect.ts");
const { hashToken } = await load("/src/modules/signin/server/hashToken.ts");
const { commonIds } = await load("/src/backend/db/seed/commonIds.ts");
const noRolesId = "00000000-0000-7000-8000-000000000004";
const session = (token, user, device, expiresAt, unlockedUntil = expiresAt) => ({
  token_hash: hashToken(token),
  user_id: commonIds.users[user] ?? noRolesId,
  device,
  expires_at: expiresAt,
  unlocked_until: unlockedUntil,
  created_at: now.toISOString(),
  confirmed_until: null,
});
const db = openDatabase(dbFile);
await db
  .insertInto("authorized_user")
  .values({
    id: noRolesId,
    email: E2E_NO_ROLES_EMAIL,
    created_at: now.toISOString(),
    last_seen_at: null,
    removed_at: null,
  })
  .execute();
await db
  .insertInto("session")
  .values([
    session(E2E_TOKEN, 0, "computer", weekLater),
    session(E2E_PHONE_TOKEN, 0, "phone", monthLater, dayEnd),
    session(E2E_BARE_PHONE_TOKEN, 1, "phone", monthLater, dayEnd),
    session(E2E_REMOVED_TOKEN, 2, "computer", weekLater),
    session(E2E_REMOVED_PHONE_TOKEN, 2, "phone", monthLater, dayEnd),
    session(E2E_EXPIRED_TOKEN, 0, "computer", minuteAgo),
    session(E2E_NO_ROLES_TOKEN, 3, "computer", weekLater),
  ])
  .execute();
// RF-US-29: two more invented accounts for the test of the changes of power (no other test uses them): the fourth
// holds Administrador and is removed; the fifth is given Administrador.
await db
  .insertInto("authorized_user")
  .values(
    [4, 5].map((n) => ({
      id: `00000000-0000-7000-8000-00000000090${n}`,
      email: `usuario${n}@ejemplo.com`,
      created_at: now.toISOString(),
    })),
  )
  .execute();
await db
  .insertInto("user_role")
  .values({ user_id: "00000000-0000-7000-8000-000000000904", role_id: "admin" })
  .execute();
// ADR-0047 §9 RF-US-21: the notice a start leaves when it gives the owner's account SuperAdministrador back.
const { openNotice } = await load("/src/backend/app/openNotice.ts");
const params = { roles: "SuperAdministrador", hasSignedIn: true };
await openNotice(db, { kind: "ownerRoles", params, now: new Date(minuteAgo) });
await db.destroy();

const { startServer } = await load("/src/backend/app/startServer.ts");
const { featureModules } = await load("/src/backend/app/featureModules.ts");
const config = {
  host: "127.0.0.1",
  port: Number(E2E_PORT),
  dbFile,
  staticDir: "dist/frontend",
  version: "e2e",
};
await startServer(config, featureModules, () => now);

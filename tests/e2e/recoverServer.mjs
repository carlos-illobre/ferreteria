// The end-to-end tests' server of recovering a copy (RF-CF-33): a service like systemd's (deploy/app.container, Restart=on-failure) that
// starts the backend again, as its own process, whenever it ends with an error, as the installation's does; only
// recover.spec.ts opens it, since it changes every datum and closes every session. The backend is the real one on a database
// file with the invented data and a fixed clock; no Google Drive is connected: nothing leaves it.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { tempFolder } from "../../tools/tempFolder.ts";

const { E2E_NOW, E2E_PORT, E2E_PHONE_TOKEN, E2E_CONFIRMED_TOKEN, E2E_BACK_TOKEN, E2E_DB_FILE } = process.env;
const now = new Date(E2E_NOW);

// The service.
const supervise = () => {
  const env = { ...process.env, E2E_DB_FILE: join(tempFolder(), "ferrebress.db") };
  let child;
  const start = () => {
    child = spawn(process.execPath, [fileURLToPath(import.meta.url)], { env, stdio: "inherit" });
    child.once("exit", (code) => (code ? start() : process.exit()));
  };
  for (const signal of ["SIGTERM", "SIGINT", "SIGHUP"])
    process.once(signal, () => {
      child.removeAllListeners("exit");
      child.once("exit", () => process.exit());
      child.kill("SIGKILL");
    });
  start();
};

// Who comes in: the first invented user, who holds every permission.
const enter = async (load, { token, device }) => {
  const { openDatabase } = await load("/src/backend/db/dialect.ts");
  const { hashToken } = await load("/src/modules/signin/server/hashToken.ts");
  const { commonIds } = await load("/src/backend/db/seed/commonIds.ts");
  const db = openDatabase(E2E_DB_FILE);
  // A phone asks for the fingerprint each day (RF-US-09).
  const dayEnd = new Date(`${now.toISOString().slice(0, 10)}T23:59:59.999-03:00`).toISOString();
  const until = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
  await db
    .insertInto("session")
    .values({
      ...{ token_hash: hashToken(token), user_id: commonIds.users[0], device, ref: token },
      ...{ expires_at: until, unlocked_until: device === "phone" ? dayEnd : until },
      created_at: now.toISOString(),
      confirmed_until: new Date(now.getTime() + 5 * 60 * 1000).toISOString(),
      confirmed_with: "phone",
    })
    .execute();
  await db.destroy();
};

// The invented data, with how it was six days before kept aside: a customer more came after.
const fill = async (load) => {
  const { openDatabase, vacuumInto } = await load("/src/backend/db/dialect.ts");
  const { seedFile } = await load("/src/backend/db/seed/seedFile.ts");
  await seedFile(E2E_DB_FILE, now);
  const db = openDatabase(E2E_DB_FILE);
  // At its minimum: a machine with little room left is not what this tries.
  await db
    .insertInto("param")
    .values({ id: "backupFreeSpacePercent", value_e4: 5 * 10_000, updated_at: now.toISOString() })
    .execute();
  await vacuumInto(db, join(E2E_DB_FILE, "..", `${basename(E2E_DB_FILE)}.before-20261210T150000Z`));
  await db
    .insertInto("customer")
    .values({
      ...{ id: "cliente-despues", name: "Cliente de prueba de después", description: "", logo_hash: null },
      ...{ invoice_type: "B", cuit: null, can_use_account: 0, blocked_at: null },
      created_at: now.toISOString(),
    })
    .execute();
  await db.destroy();
  await enter(load, { token: E2E_PHONE_TOKEN, device: "phone" });
  await enter(load, { token: E2E_CONFIRMED_TOKEN, device: "computer" });
};

// The application, once.
const run = async () => {
  const vite = await createServer({
    configFile: "vite.backend.config.ts",
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
    optimizeDeps: { noDiscovery: true, entries: [] },
  });
  const load = (path) => vite.ssrLoadModule(path);
  const isNew = !existsSync(E2E_DB_FILE);
  if (isNew) await fill(load);
  const { startRecovering } = await load("/src/backend/app/startRecovering.ts");
  const { serverRestart } = await load("/src/backend/app/serverRestart.ts");
  const { startServer } = await load("/src/backend/app/startServer.ts");
  const { featureModules } = await load("/src/backend/app/featureModules.ts");
  const config = {
    ...{ host: "127.0.0.1", port: Number(E2E_PORT), dbFile: E2E_DB_FILE },
    ...{ staticDir: "dist/frontend", version: "e2e" },
  };
  const exit = (code) => process.exit(code);
  const server = await startRecovering({
    dbFile: E2E_DB_FILE,
    start: () => startServer(config, featureModules, () => now),
    exit,
  });
  serverRestart.use({ close: server.close, exit });
  // After a recovery nobody is in: who the test comes in as, once it saw that.
  if (!isNew) await enter(load, { token: E2E_BACK_TOKEN, device: "computer" });
};

if (E2E_DB_FILE) await run();
else supervise();

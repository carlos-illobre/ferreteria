// Tests only (RF-CF-33): a server whose database is a file, as the real one, with a good copy in the invented Google Drive (never
// Google) and things done after it, all invented; what the process would do when it ends; and its next start.
import { join } from "node:path";
import type { Context } from "hono";
import type { Kysely } from "kysely";
import { vi } from "vitest";
import type { AppEnv } from "@backend/app/appEnv";
import { maintenance } from "@backend/app/maintenance";
import { serverRestart } from "@backend/app/serverRestart";
import { startRecovering } from "@backend/app/startRecovering";
import { openDatabase, vacuumInto } from "@backend/db/dialect";
import { migrate } from "@backend/db/migrate";
import { migrationFiles } from "@backend/db/migrationFiles";
import type { Database } from "@backend/db/schema";
import type { CopyBench } from "./copyFixtures";
import { copyEnv } from "./copyFixtures";
import { confirmRecover } from "./confirmRecover";
import { prepareRecover } from "./prepareRecover";
import { recoverTold } from "./recoverTold";
import { recovery } from "./recovery";
import { restoreNotices } from "./restoreNotices";
import { runCopy } from "./runCopy";
import { twoDrives, type TwoDrives } from "./severalDrivesFixtures";

export const copyTime = "2026-12-16T15:00:00.000Z";

export interface RecoverBench extends TwoDrives {
  // The file of the database in use, and the copy made before.
  dbFile: string;
  copyId: string;
  userId: string;
  c: Context<AppEnv>;
  // How the process ended, by its codes.
  ended: number[];
}

export const sell = (db: Kysely<Database>, id: string, pesos: number): Promise<unknown> =>
  db
    .insertInto("sale")
    .values({
      ...{ id, sold_at: copyTime, day: "2026-12-16", is_paper: 0, payment_method: "cash" },
      ...{ invoice_type: "B", customer_id: null, surcharge_e2: 0, total_cents: pesos * 100 },
      created_at: copyTime,
    })
    .execute();

const contextOf = (bench: CopyBench, db: Kysely<Database>, userId: string): Context<AppEnv> => {
  const session = { userId, device: "computer", ref: "ingreso-1", email: "", isConfirmed: true };
  const { clock, filesDir } = bench.context;
  return { var: { db, clock, filesDir, session } } as unknown as Context<AppEnv>;
};

export const recoverBench = async (): Promise<RecoverBench> => {
  const made = await twoDrives();
  for (const [name, value] of Object.entries(copyEnv)) vi.stubEnv(name, value);
  vi.stubGlobal("fetch", made.context.google.fetch);
  recovery.leave();
  const dbFile = join(made.dataDir, "ferrebress.db");
  await vacuumInto(made.db, dbFile);
  await made.db.destroy();
  const db = openDatabase(dbFile);
  const bench = { ...made, db, context: { ...made.context, db } };
  const { id } = await db.selectFrom("authorized_user").select("id").executeTakeFirstOrThrow();
  await sell(db, "venta-vieja", 100);
  await runCopy(bench.context, "manual");
  const copyId = String(bench.copies().find(({ name }) => name.endsWith(".gz"))?.name);
  bench.setNow("2026-12-16T18:00:00.000Z");
  const ended: number[] = [];
  serverRestart.use({ close: () => db.destroy(), exit: (code) => void ended.push(code) });
  return { ...bench, dbFile, copyId, userId: id, c: contextOf(bench, db, id), ended };
};

// The service starts the process again: what main does, with the start tasks that tell it.
export const startAgain = (bench: RecoverBench, fail?: string): Promise<Kysely<Database>> =>
  startRecovering({
    dbFile: bench.dbFile,
    exit: vi.fn(),
    start: async () => {
      const db = openDatabase(bench.dbFile);
      await migrate(db, migrationFiles);
      if (fail) {
        await db.destroy();
        throw new Error(fail);
      }
      const start = { db, clock: bench.context.clock, filesDir: bench.context.filesDir };
      await recoverTold(start);
      await restoreNotices(start);
      return db;
    },
  });

export const salesOf = async (db: Kysely<Database>): Promise<string[]> =>
  (await db.selectFrom("sale").select("id").orderBy("id").execute()).map(({ id }) => id);

export const prepare = async (
  bench: Pick<RecoverBench, "c" | "copyId">,
  id = bench.copyId,
): Promise<void> => {
  await (
    await prepareRecover(bench.c, id)
  ).done;
};
export const confirm = async (
  bench: Pick<RecoverBench, "c" | "copyId">,
  id = bench.copyId,
): Promise<void> => {
  await (
    await confirmRecover(bench.c, id)
  ).done;
};

// After each test: nothing on its way, nor of the invented server.
export const endRecovering = (): void => {
  maintenance.end();
  serverRestart.use(null);
  recovery.failed("");
  recovery.leave();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
};

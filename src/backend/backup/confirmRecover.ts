// RF-CF-33, ADR-0048 §20: «Recuperar esta copia», once confirmed: nothing more is written (maintenance) and every screen hears it; a copy of
// what is in use goes to the Google Drives that answer, and the database in use itself stays on the server, whole, beside the new one;
// what belongs to this server is carried over; the order is left for the next start and the server ends, for the service
// to start it again (db/databaseOrder, app/serverRestart). Anything that fails before leaves everything as it was.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { databaseOrder } from "@backend/db/databaseOrder";
import { events } from "@backend/app/events";
import { maintenance } from "@backend/app/maintenance";
import { recordFailure } from "@backend/app/recordFailure";
import { serverRestart } from "@backend/app/serverRestart";
import { databaseStorage } from "@backend/db/dialect";
import { ApiError } from "@modules/request-guard/server/apiError";
import { carryOver } from "./carryOver";
import { recoverRun } from "./recoverRun";
import { recovery, type ReadyCopy } from "./recovery";
import type { RecoveredBy } from "./recoverTold";
import type { RestoreRun } from "./restoreRun";
import { runCopy } from "./runCopy";

interface Confirmed {
  copy: ReadyCopy;
  by: RecoveredBy;
  dbFile: string;
}

const isCopyRunning = async ({ db }: RestoreRun): Promise<boolean> =>
  Boolean(await db.selectFrom("backup_run").select("id").where("busy", "=", 1).executeTakeFirst());

const putInPlace = async (run: RestoreRun, { copy, by, dbFile }: Confirmed): Promise<void> => {
  await events.sendAll("recovering", { isOn: true });
  // As a scheduled one, so it never takes the place of those made by hand, perhaps the very one recovered. One that fails is
  // in its row, with why: the database in use stays on the server all the same.
  const outcome = await runCopy(run, "frequent");
  if (outcome === "busy") throw new Error("A copy started meanwhile.");
  await carryOver(run.db, { file: databaseOrder.readyOf(dbFile), now: run.clock() });
  databaseOrder.give(dbFile, { before: copy.before, about: by });
  await serverRestart.now();
};

const leftAsItWas = async (run: RestoreRun, dbFile: string, error: unknown): Promise<void> => {
  console.error("A copy could not be put in place:", error);
  databaseOrder.settle(dbFile);
  maintenance.end();
  recovery.failed("No se pudo recuperar la copia. Todo quedó como estaba.");
  await events.sendAll("recovering", { isOn: false });
  await recordFailure(run, { where: "copias de seguridad", error });
};

// It resolves once it started; done, when the server ends or everything was left as it was.
export const confirmRecover = async (c: Context<AppEnv>, id: string): Promise<{ done: Promise<void> }> => {
  const run = recoverRun(c);
  if (await isCopyRunning(run))
    throw new ApiError(409, "recover_copy_running", "A copy is being made: wait for it to end.");
  const { file: dbFile } = await databaseStorage(run.db);
  const copy = recovery.take(id, run.clock());
  maintenance.begin();
  const { userId, device, ref } = c.var.session;
  const by = { name: id, userId, device, sessionRef: ref };
  const done = putInPlace(run, { copy, by, dbFile });
  return { done: done.catch((error: unknown) => leftAsItWas(run, dbFile, error)) };
};

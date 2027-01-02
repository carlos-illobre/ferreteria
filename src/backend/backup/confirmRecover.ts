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
import { databaseStorage, openDatabase } from "@backend/db/dialect";
import type { RecoverPlan } from "@shared/backup/types";
import { securityLimits } from "@shared/security/securityLimits";
import { ApiError } from "@modules/request-guard/server/apiError";
import { carryOver } from "./carryOver";
import { recoverLost } from "./recoverLost";
import { recoverRun } from "./recoverRun";
import { recovery, type ReadyCopy } from "./recovery";
import type { RecoveredBy } from "./recoverTold";
import type { RestoreRun } from "./restoreRun";
import { startCopy } from "./runCopy";

interface Confirmed {
  copy: ReadyCopy;
  by: RecoveredBy;
  dbFile: string;
}

const isCopyRunning = async ({ db }: RestoreRun): Promise<boolean> =>
  Boolean(await db.selectFrom("backup_run").select("id").where("busy", "=", 1).executeTakeFirst());

// As a scheduled one, so it never takes the place of those made by hand, perhaps the very one recovered; with its files. One that fails,
// or a Drive too slow, does not stop it: the database in use stays on the server, whole, and so do its files.
const copyNow = async (run: RestoreRun): Promise<void> => {
  const started = await startCopy(run, "frequent");
  if (typeof started === "string") throw new Error("A copy started meanwhile.");
  const slow = new Promise((done) => setTimeout(done, securityLimits.recoverCopySeconds * 1000).unref());
  await Promise.race([started.done.then(() => started.files), slow]);
};

const putInPlace = async (run: RestoreRun, { copy, by, dbFile }: Confirmed): Promise<void> => {
  await events.sendAll("recovering", { isOn: true });
  await copyNow(run);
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

// What would be lost now that nothing more is saved, against what the person saw; null: the same.
const changedPlan = async (run: RestoreRun, { copy, dbFile }: Confirmed): Promise<RecoverPlan | null> => {
  const ready = openDatabase(databaseOrder.readyOf(dbFile));
  const lost = await recoverLost(run.db, ready).finally(() => ready.destroy());
  return lost.join() === copy.plan.lost.join() ? null : { ...copy.plan, lost, hasChanged: true };
};

// Whether it may go on; if not, everything goes on as it was, and the screen says why.
const mayGoOn = async (c: Context<AppEnv>, run: RestoreRun, confirmed: Confirmed): Promise<boolean> => {
  maintenance.begin();
  const { copy } = confirmed;
  const plan = (await maintenance.rested(c, securityLimits.recoverRestSeconds * 1000))
    ? await changedPlan(run, confirmed)
    : { ...copy.plan, hasChanged: true };
  if (!plan) return true;
  maintenance.end();
  recovery.isReady({ ...copy, plan }, run.clock());
  return false;
};

// It resolves once it started, or stopped to show what changed; done, when the server ends or everything was left as it was.
export const confirmRecover = async (c: Context<AppEnv>, id: string): Promise<{ done: Promise<void> }> => {
  const run = recoverRun(c);
  if (await isCopyRunning(run))
    throw new ApiError(409, "recover_copy_running", "A copy is being made: wait for it to end.");
  const { file: dbFile } = await databaseStorage(run.db);
  const copy = recovery.take(id, run.clock());
  const { userId, device, ref } = c.var.session;
  const confirmed = { copy, by: { name: id, userId, device, sessionRef: ref }, dbFile };
  const failed = (error: unknown): Promise<void> => leftAsItWas(run, dbFile, error);
  const isGoing = await mayGoOn(c, run, confirmed).catch((error: unknown) => failed(error).then(() => false));
  return { done: isGoing ? putInPlace(run, confirmed).catch(failed) : Promise.resolve() };
};

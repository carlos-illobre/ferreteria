// CU-20 «hacer una copia ahora» (RF-CF-09, RF-CF-12, ADR-0048 §6 and §9): the copy takes the one slot and the answer
// goes at once, so the state already shows it running and the person keeps using the app; the rest of the copy
// runs after it. With another copy or a restore test running, «Ya se está haciendo una copia». When it ends, well or
// not, every screen of the copies hears it (backupChanged) and asks for the state again.
import type { Context } from "hono";
import type { CopyNowAnswer } from "@shared/backup/types";
import { securityLimits } from "@shared/security/securityLimits";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { events } from "@backend/app/events";
import { recordFailure, type FailureContext } from "@backend/app/recordFailure";
import { configuredBackups } from "./backupConfig";
import { backupTimer } from "./backupTimer";
import { freeSpacePercent } from "./freeSpace";
import { startCopy } from "./runCopy";

// A copy fails into backup_run by itself; this is only for what broke even that (the database locked or closed): it is
// told, and the timer arms again, which frees the slot the copy still holds (S5 SRV-6).
export const afterCopy = async (context: FailureContext, done: Promise<unknown>): Promise<void> => {
  try {
    await done;
  } catch (error) {
    console.error("A copy made by hand stopped:", error);
    await recordFailure(context, { where: "copias de seguridad", error });
    void backupTimer.rearm();
  }
  await events.sendAll("backupChanged", {});
};

export const copyNow = async (c: Context<AppEnv>): Promise<CopyNowAnswer> => {
  configuredBackups(process.env);
  const { db, clock, filesDir } = c.var;
  const google = { fetch: (...args: Parameters<typeof fetch>) => fetch(...args) };
  const disk = { freeSpace: freeSpacePercent, restoreBytes: securityLimits.restoreDatabaseBytes };
  const context = { db, clock, filesDir, env: process.env, google, ...disk };
  const started = await startCopy(context, "manual");
  // Configured here means a target too: only another run in the slot is left.
  if (typeof started === "string") {
    auditSummary({ rejected: "copy_already_running" });
    return { isAlreadyRunning: started === "busy" };
  }
  void afterCopy(context, started.done);
  void started.files.then(() => events.sendAll("backupChanged", {}));
  return { isAlreadyRunning: false };
};

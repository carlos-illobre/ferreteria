// RF-CF-33, RF-CF-24, ADR-0048 §20: what recovering from the screen runs with, the same the terminal's command does. Preproduction
// recovers only by the terminal, with the copy production gave it (ADR-0057 §5).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { migrationFiles } from "@backend/db/migrationFiles";
import { ApiError } from "@modules/request-guard/server/apiError";
import { securityLimits } from "@shared/security/securityLimits";
import { restoreTargetOf } from "./copyTarget";
import { diskBytes, freeSpacePercent } from "./freeSpace";
import type { RestoreRun } from "./restoreRun";
import { wholeDirOf } from "./wholeCopy";

// lines: what it tells, for the screen.
export const recoverRun = (c: Context<AppEnv>, lines: string[] = []): RestoreRun => {
  const { db, clock, filesDir } = c.var;
  const target = restoreTargetOf(process.env);
  if (!target || target.installation === "preproduccion")
    throw new ApiError(409, "recover_not_here", "This installation recovers no copies from the screen.");
  return {
    ...{ db, clock, filesDir, target, env: process.env, migrations: migrationFiles },
    google: { fetch: (...args: Parameters<typeof fetch>) => fetch(...args) },
    ...{ freeSpace: freeSpacePercent, disk: diskBytes, restoreBytes: securityLimits.restoreDatabaseBytes },
    wholeDir: wholeDirOf(filesDir, "server"),
    print: (line) => void lines.push(line),
  };
};

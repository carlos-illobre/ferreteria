// The start tasks of the backups (ADR-0048 §4 and §6): first, the rows that name a file not on disk are left without it
// (RF-CF-07). «backup» sorts first of the start tasks (featureModules' glob), so Planillas never retries a sheet whose
// file is gone. Then a copy left halfway by a stop ends as failed, so it does not hold back the next ones, what it left of putting a copy together goes, and a restore
// from the terminal opens its notice (RF-CF-20); one from the screen, who did it, or that it went back (recoverTold). Preproduction forgets a Drive token left there (RF-CF-23). Last, the copies' timer arms without holding the start back: what
// passed its time runs at once, and a change of the shop's hours arms it again (RF-CF-09).
import type { AfterListen, StartContext } from "@backend/app/featureModules";
import { shopHoursChanged } from "@backend/app/shopHoursChanged";
import { backupTimer } from "./backupTimer";
import { freeDrivesLeft } from "./drivesLeft";
import { forgetStrayDrive } from "./forgetStrayDrive";
import { freeInterrupted } from "./freeInterrupted";
import { securityLimits } from "@shared/security/securityLimits";
import { freeSpacePercent } from "./freeSpace";
import { missingFiles } from "./missingFiles";
import { recoverTold } from "./recoverTold";
import { restoreNotices } from "./restoreNotices";
import { emptyWholeDir, wholeDirOf } from "./wholeCopy";

export const onStart = async (start: StartContext): Promise<AfterListen> => {
  await missingFiles(start);
  await freeInterrupted(start);
  await emptyWholeDir(wholeDirOf(start.filesDir, "server"));
  await recoverTold(start);
  await restoreNotices(start);
  await forgetStrayDrive(start.filesDir, process.env);
  const disk = { freeSpace: freeSpacePercent, restoreBytes: securityLimits.restoreDatabaseBytes };
  void backupTimer.start({ ...start, env: process.env, google: { fetch }, ...disk });
  shopHoursChanged.listen(backupTimer.rearm);
  // Once it answers, the database of before does not come back by itself.
  return () => freeDrivesLeft(start.db, start.filesDir);
};

// The restore's own part inside the app (RF-CF-14, RF-CF-20, RF-CF-33, ADR-0048 §11.9, §12 and §20), for the terminal and for the screen:
// with the free space of a copy (in preproduction, with the copy decompressed: ADR-0057 §3), the copy, checked as the
// restore test checks it, left in the destination given (beside the live database, never on it), up to today's
// migrations and finished (finishRestore), with its files. Whoever asked then puts it in place: deploy/backup-restore.sh with the service
// stopped, or the next start (db/databaseOrder). data/secrets/ is never touched.
import { mkdir, rm } from "node:fs/promises";
import { dirname } from "node:path";
import { bringItsFiles } from "./bringItsFiles";
import { finishRestore } from "./finishRestore";
import { restoreProblem } from "./restoreProblem";
import { hasRoomForCopy } from "./restoreRoom";
import type { RestoreSource } from "./restoreOrder";
import { hasRoomToRestore, refuse, type RestoreRun } from "./restoreRun";
import { fetchCopy } from "./restoreSource";

export interface Preparing {
  source: RestoreSource;
  destination: string;
  // The name the live database gets beside the restored one, kept in the row (reason_params) for whoever looks.
  before: string;
}

const clear = async (file: string): Promise<void> => {
  await Promise.all(["", "-wal", "-shm"].map((end) => rm(`${file}${end}`, { force: true })));
};

export const prepareRestore = async (run: RestoreRun, preparing: Preparing): Promise<boolean> => {
  if (!(await hasRoomToRestore(run))) return false;
  const copy = await fetchCopy(run, preparing.source);
  if (typeof copy === "string") return refuse(run, copy);
  if (!(await hasRoomForCopy(run, copy.manifest))) return false;
  const file = preparing.destination;
  await clear(file);
  await mkdir(dirname(file), { recursive: true });
  const { migrations, target, restoreBytes: maxBytes } = run;
  const problem = await restoreProblem(copy.name, { ...copy, file, migrations, target, maxBytes });
  if (problem) {
    await clear(file);
    return refuse(run, problem);
  }
  await finishRestore(run, { ...copy, sizeBytes: copy.bytes.length }, preparing);
  await bringItsFiles(run, copy.manifest, file);
  run.print(`La copia ${copy.name} está comprobada y lista para restaurar.`);
  return true;
};

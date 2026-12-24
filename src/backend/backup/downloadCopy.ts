// `bajar <copia> <carpeta>` inside the app (ADR-0057 §5, RF-CF-24): any installation with copies downloads one of its
// own from Drive, with the free space of a copy, and checks it as a restore does before decompressing it (its name and
// its .json are this app's and environment's, its SHA-256 is its .json's and the one backup_run keeps); then leaves
// the .db.gz and its .json, 600, the .json with who may do what now (accessNow: who was removed after the copy), in that folder of data/, where deploy/backup-restore.sh takes them to the admin's
// folder. Preproduction takes them from there with `probar-archivo` and `desde-archivo`. Nothing else is touched.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { readAccessNow, withAccessNow } from "./accessNow";
import { checkDownload } from "./checkCopy";
import { manifestNameOf } from "./restoreCopies";
import { failureText } from "./restoreProblem";
import { hasRoomToRestore, refuse, type RestoreRun } from "./restoreRun";
import { fetchCopy } from "./restoreSource";

export const downloadCopy = async (
  run: RestoreRun,
  { name, folder }: { name: string; folder: string },
): Promise<boolean> => {
  if (!(await hasRoomToRestore(run))) return false;
  const copy = await fetchCopy(run, { drive: name });
  if (typeof copy === "string") return refuse(run, copy);
  const failure = checkDownload({ ...copy, target: run.target });
  if (failure) return refuse(run, failureText(name, failure, run.target));
  await mkdir(folder, { recursive: true, mode: 0o700 });
  await writeFile(join(folder, name), copy.bytes, { mode: 0o600 });
  const manifest = withAccessNow(copy.manifest, await readAccessNow(run.db, run.clock()));
  await writeFile(join(folder, manifestNameOf(name)), manifest, { mode: 0o600 });
  run.print(`La copia ${name} bajó igual a la que se copió (su suma de control coincide).`);
  return true;
};

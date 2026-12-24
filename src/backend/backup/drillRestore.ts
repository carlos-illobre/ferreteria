// `probar <copia>`, the restore drill by SSH (RF-CF-14, ADR-0048 §11.5 and §12): the same checks as a restore, in
// data/restore-drill/ (apart from the automatic test's folder), with the free space of a copy, never touching the live database; it says how long
// it took (RNF-16 counts it) and leaves nothing.
import { mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { restoreProblem } from "./restoreProblem";
import { hasRoomToRestore, refuse, type RestoreRun } from "./restoreRun";
import { fetchCopy } from "./restoreSource";

const drill = async (run: RestoreRun, name: string, work: string): Promise<boolean> => {
  const startedAt = run.clock().getTime();
  if (!(await hasRoomToRestore(run))) return false;
  const copy = await fetchCopy(run, { drive: name });
  if (typeof copy === "string") return refuse(run, copy);
  await mkdir(work, { recursive: true });
  const file = join(work, "copy.db");
  const { migrations, target, restoreBytes: maxBytes } = run;
  const problem = await restoreProblem(name, { ...copy, file, migrations, target, maxBytes });
  if (problem) return refuse(run, problem);
  const seconds = Math.round((run.clock().getTime() - startedAt) / 1000);
  run.print(
    `La copia ${name} sirve: bajó igual, está sana, tiene las filas que tenía y se pone al día con la versión instalada. Tardó ${seconds} segundos. La base en uso no se tocó.`,
  );
  return true;
};

export const drillRestore = async (run: RestoreRun, name: string): Promise<boolean> => {
  const work = join(dirname(run.filesDir), "restore-drill");
  await rm(work, { recursive: true, force: true });
  try {
    return await drill(run, name, work);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
};

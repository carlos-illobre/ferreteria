// `probar <copia>` and `probar-archivo <archivo>`, the restore drill by SSH (RF-CF-14, RF-CF-24, ADR-0048 §11.5 and
// §12, ADR-0057 §5): the same checks as a restore, of a copy of Drive or one brought by hand, in data/restore-drill/
// (apart from the automatic test's folder), with the free space of a restore, never touching the live database; it
// says how long it took (RNF-16 counts it) and leaves nothing.
import { mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { RestoreSource } from "./restoreOrder";
import { restoreProblem } from "./restoreProblem";
import { hasRoomForCopy } from "./restoreRoom";
import { hasRoomToRestore, refuse, type RestoreRun } from "./restoreRun";
import { fetchCopy } from "./restoreSource";

const drill = async (run: RestoreRun, source: RestoreSource, work: string): Promise<boolean> => {
  const startedAt = run.clock().getTime();
  if (!(await hasRoomToRestore(run))) return false;
  const copy = await fetchCopy(run, source);
  if (typeof copy === "string") return refuse(run, copy);
  if (!(await hasRoomForCopy(run, copy.manifest))) return false;
  await mkdir(work, { recursive: true });
  const file = join(work, "copy.db");
  const { migrations, target, restoreBytes: maxBytes } = run;
  const { name } = copy;
  const problem = await restoreProblem(name, { ...copy, file, migrations, target, maxBytes });
  if (problem) return refuse(run, problem);
  const seconds = Math.round((run.clock().getTime() - startedAt) / 1000);
  run.print(
    `La copia ${name} sirve: bajó igual, está sana, tiene las filas que tenía y se pone al día con la versión instalada. Tardó ${seconds} segundos. La base en uso no se tocó.`,
  );
  return true;
};

export const drillRestore = async (run: RestoreRun, source: RestoreSource): Promise<boolean> => {
  const work = join(dirname(run.filesDir), "restore-drill");
  await rm(work, { recursive: true, force: true });
  try {
    return await drill(run, source, work);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
};

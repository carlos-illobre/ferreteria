// RF-CF-33, ADR-0048 §20: «Volver atrás»: the database of before an earlier recovery, prepared as a copy is: taken as one (without
// sessions nor passkeys), sound, up to today's migrations and with who was removed since still out. The one kept is
// only read.
import { rm, stat } from "node:fs/promises";
import { basename } from "node:path";
import { emptyTables, snapshotFacts } from "@backend/db/backupSnapshot";
import { openDatabase, vacuumInto } from "@backend/db/dialect";
import { migrate } from "@backend/db/migrate";
import { finishRestore } from "./finishRestore";
import { hasRoomToRestore, refuse, type RestoreRun } from "./restoreRun";
import { technicalTables } from "./tableKinds";

interface PreparingBefore {
  file: string;
  destination: string;
  before: string;
}

// null: it serves, and it is in its destination.
const problemOf = async (run: RestoreRun, { file, destination }: PreparingBefore): Promise<string | null> => {
  const kept = openDatabase(file);
  try {
    await vacuumInto(kept, destination);
  } finally {
    await kept.destroy();
  }
  if (!(await snapshotFacts(destination, [])))
    return "La base de antes no pasó la revisión. No se tocó nada.";
  const taken = openDatabase(destination);
  try {
    // It may be of an older version, without some of the tables: first up to date, then emptied.
    await migrate(taken, run.migrations);
    await emptyTables(taken, technicalTables);
    return null;
  } finally {
    await taken.destroy();
  }
};

export const prepareBefore = async (run: RestoreRun, preparing: PreparingBefore): Promise<boolean> => {
  if (!(await hasRoomToRestore(run))) return false;
  await rm(preparing.destination, { force: true });
  const problem = await problemOf(run, preparing);
  if (problem) return refuse(run, problem);
  const { size } = await stat(preparing.destination);
  const copy = { name: basename(preparing.file), driveFileId: null, accessNow: null, sizeBytes: size };
  await finishRestore(run, copy, preparing);
  return true;
};

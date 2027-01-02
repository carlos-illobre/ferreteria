// The last of preparing a database to restore (ADR-0048 §12 and §20), a copy of Drive or the database of before: the accounts removed after it
// still removed, and the changes of roles and permissions after it told and counted, both against the access in use
// where the copy comes from (in preproduction, production's: accessNow); in preproduction, without the copies' anomalies, what
// was kept without internet nor the salaries; with its row in backup_run, not told yet (is_notified 0), so the app opens
// its notice, with that count, when it starts on it.
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { newId } from "@backend/app/newId";
import { shopClock } from "@backend/app/shopClock";
import { compactDatabase, openDatabase } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { accessChanges, nameIn } from "./accessChanges";
import { readAccessNow, type AccessNow } from "./accessNow";
import { dropCopyAnomalies } from "./dropCopyAnomalies";
import { dropOffline } from "./dropOffline";
import { dropPayroll } from "./dropPayroll";
import { emptyRun } from "./emptyRun";
import { keepRemoved } from "./keepRemoved";
import type { RestoreRun } from "./restoreRun";
import type { FetchedCopy } from "./restoreSource";

export interface RestoredCopy extends Pick<FetchedCopy, "name" | "driveFileId" | "accessNow"> {
  sizeBytes: number;
}

interface Writing {
  copy: RestoredCopy;
  before: string;
  // Changes of roles and permissions after the copy, left as it has them.
  changes: number;
}

const writeRow = async (run: RestoreRun, restored: Kysely<Database>, { copy, before, changes }: Writing) => {
  const now = run.clock().toISOString();
  await restored
    .insertInto("backup_run")
    .values({
      ...emptyRun,
      id: newId(run.clock()),
      operation: "restore",
      copy_kind: null,
      status: "done",
      busy: null,
      started_at: now,
      finished_at: now,
      file_name: copy.name,
      drive_file_id: copy.driveFileId,
      size_bytes: copy.sizeBytes,
      reason: null,
      reason_params: JSON.stringify({ before, changes }),
      is_notified: 0,
    })
    .execute();
};

interface AccessAfter {
  now: AccessNow;
  removed: string[];
  changes: string[];
}

// Tells the terminal who stays removed and what to look over; in preproduction, until when it is known.
const printAccess = (run: RestoreRun, { now, removed, changes }: AccessAfter): void => {
  if (removed.length > 0)
    run.print(
      `Siguen sacadas las cuentas que se sacaron después de la copia: ${removed.map((id) => nameIn(now.people, id)).join(", ")}.`,
    );
  if (changes.length > 0)
    run.print(
      "Estos cambios de roles y permisos son de después de la copia y quedan como estaban en ella; revisalos en Administración:",
    );
  for (const line of changes) run.print(`- ${line}`);
  if (run.target.installation !== "preproduccion") return;
  const at = new Date(now.at);
  run.print(
    `Es lo que había en producción el ${dayMonthYear(businessDay(at))} a las ${shopClock(at)}, cuando se bajó la copia: a quien saques allá después, sacalo también acá.`,
  );
};

// destination: the prepared database, up to date.
export const finishRestore = async (
  run: RestoreRun,
  copy: RestoredCopy,
  { destination, before }: { destination: string; before: string },
): Promise<void> => {
  const now = copy.accessNow ?? (await readAccessNow(run.db, run.clock()));
  const restored = openDatabase(destination);
  try {
    const removed = await keepRemoved(now, restored);
    const changes = accessChanges(now, await readAccessNow(restored, run.clock()));
    if (run.target.installation === "preproduccion") {
      await dropCopyAnomalies(restored);
      await dropOffline(restored);
      await dropPayroll(restored);
      // Deleted rows stay in the file until it is written again. The room it takes meanwhile is the disk's free share.
      await compactDatabase(restored);
    }
    await writeRow(run, restored, { copy, before, changes: changes.length });
    printAccess(run, { now, removed, changes });
  } finally {
    await restored.destroy();
  }
};

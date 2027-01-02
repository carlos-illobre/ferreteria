// The restore's own part inside the app (RF-CF-14, RF-CF-20, ADR-0048 §11.9 and §12): with the free space of a copy
// (in preproduction, with the copy decompressed: ADR-0057 §3),
// the copy, checked as the restore test checks it, left in the destination deploy/backup-restore.sh gives (beside
// the live database, never on it), up to today's migrations; the accounts removed after it still removed, and the
// changes of roles and permissions after it listed on the terminal and counted, both against the access in use where
// the copy comes from (in preproduction, production's: accessNow); in preproduction, without the copies' anomalies, what
// was kept without internet nor the salaries; with its row in backup_run: a restore
// from the terminal, not told yet (is_notified 0), so the app opens its notice, with that count, when it starts on it. It is not audited: nobody acts in the app (ADR-0050 §12). The
// script then stops the service and puts it in place; data/secrets/ and the files are never touched.
import { mkdir, rm } from "node:fs/promises";
import { dirname } from "node:path";
import type { Kysely } from "kysely";
import { newId } from "@backend/app/newId";
import { compactDatabase, openDatabase } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { businessDay } from "@backend/app/businessDay";
import { shopClock } from "@backend/app/shopClock";
import { accessChanges, nameIn } from "./accessChanges";
import { readAccessNow, type AccessNow } from "./accessNow";
import { bringItsFiles } from "./bringItsFiles";
import { dropCopyAnomalies } from "./dropCopyAnomalies";
import { dropOffline } from "./dropOffline";
import { dropPayroll } from "./dropPayroll";
import { emptyRun } from "./emptyRun";
import { keepRemoved } from "./keepRemoved";
import { restoreProblem } from "./restoreProblem";
import { hasRoomForCopy } from "./restoreRoom";
import type { RestoreSource } from "./restoreOrder";
import { hasRoomToRestore, refuse, type RestoreRun } from "./restoreRun";
import { fetchCopy, type FetchedCopy } from "./restoreSource";

export interface Preparing {
  source: RestoreSource;
  destination: string;
  // The name the live database gets beside the restored one, kept in the row (reason_params) for whoever looks.
  before: string;
}

const clear = async (file: string): Promise<void> => {
  await Promise.all(["", "-wal", "-shm"].map((end) => rm(`${file}${end}`, { force: true })));
};

interface Writing {
  copy: FetchedCopy;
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
      size_bytes: copy.bytes.length,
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

const finish = async (run: RestoreRun, copy: FetchedCopy, { destination, before }: Preparing) => {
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
  await finish(run, copy, preparing);
  await bringItsFiles(run, copy.manifest, file);
  run.print(`La copia ${copy.name} está comprobada y lista para restaurar.`);
  return true;
};

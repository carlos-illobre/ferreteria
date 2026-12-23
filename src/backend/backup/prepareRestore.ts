// The restore's own part inside the app (RF-CF-14, RF-CF-20, ADR-0048 §11.9 and §12): the copy, checked as the
// restore test checks it, left in the destination deploy/backup-restore.sh gives (beside the live database, never on
// it), up to today's migrations, with its row in backup_run: a restore from the terminal, not told yet (is_notified
// 0), so the app opens its notice when it starts on it. It is not audited: nobody acts in the app (ADR-0050 §12). The
// script then stops the service and puts it in place; data/secrets/ and the files are never touched.
import { mkdir, rm } from "node:fs/promises";
import { dirname } from "node:path";
import { newId } from "@backend/app/newId";
import { openDatabase } from "@backend/db/dialect";
import { emptyRun } from "./emptyRun";
import { restoreProblem } from "./restoreProblem";
import type { RestoreSource } from "./restoreOrder";
import { refuse, type RestoreRun } from "./restoreRun";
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

const writeRow = async (run: RestoreRun, copy: FetchedCopy, { destination, before }: Preparing) => {
  const now = run.clock().toISOString();
  const restored = openDatabase(destination);
  try {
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
        reason_params: JSON.stringify({ before }),
        is_notified: 0,
      })
      .execute();
  } finally {
    await restored.destroy();
  }
};

export const prepareRestore = async (run: RestoreRun, preparing: Preparing): Promise<boolean> => {
  const copy = await fetchCopy(run, preparing.source);
  if (typeof copy === "string") return refuse(run, copy);
  const file = preparing.destination;
  await clear(file);
  await mkdir(dirname(file), { recursive: true });
  const problem = await restoreProblem(copy.name, { ...copy, file, migrations: run.migrations });
  if (problem) {
    await clear(file);
    return refuse(run, problem);
  }
  await writeRow(run, copy, preparing);
  run.print(`La copia ${copy.name} está comprobada y lista para restaurar.`);
  return true;
};

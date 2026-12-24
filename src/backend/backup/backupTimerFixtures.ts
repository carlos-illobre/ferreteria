// Tests only (plan C13): the backups' timer on testApp's invented database, with the clock and setTimeout faked (no
// real wait) and invented tasks that only count what they are asked: no copy nor Google ever runs.
import { vi } from "vitest";
import type { Kysely } from "kysely";
import type { BackupCopyKind, BackupOperation } from "@shared/backup/types";
import { securityLimits } from "@shared/security/securityLimits";
import { newId } from "@backend/app/newId";
import { testApp } from "@backend/app/testApp";
import type { Database } from "@backend/db/schema";
import type { BackupTasks } from "./backupTimer";
import type { CopyContext } from "./copyRun";
import { emptyRun } from "./emptyRun";
import { freeSpacePercent } from "./freeSpace";

// Argentina's wall clock.
export const at = (text: string): Date => new Date(`${text}-03:00`);

export const timerEnv = { BACKUP_APP: "ferrebress", BACKUP_ENVIRONMENT: "produccion" };

export interface TimerBench {
  db: Kysely<Database>;
  context: CopyContext;
  // What the timer asked, in order: "frequent", "closing" or "test".
  asked: string[];
  tasks: BackupTasks;
}

export const timerBench = async (
  now: string,
  env: Record<string, string> = timerEnv,
): Promise<TimerBench> => {
  const { db, filesDir } = await testApp();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "Date"] });
  vi.setSystemTime(at(now));
  const asked: string[] = [];
  const tasks: BackupTasks = {
    copy: (_, request) => Promise.resolve(asked.push(request)),
    test: () => Promise.resolve(asked.push("test")),
  };
  // The tasks are invented: no copy asks the disk.
  const freeSpace = freeSpacePercent;
  const context: CopyContext = {
    db,
    clock: () => new Date(),
    filesDir,
    env,
    google: { fetch },
    freeSpace,
    restoreBytes: securityLimits.restoreDatabaseBytes,
  };
  return { db, context, asked, tasks };
};

// A run of backup_run that started then, as the copies and the test leave it.
export const ran = async (
  db: Kysely<Database>,
  {
    operation,
    startedAt,
    kind = "frecuente",
  }: { operation: BackupOperation; startedAt: string; kind?: BackupCopyKind },
): Promise<void> => {
  const started = at(startedAt);
  await db
    .insertInto("backup_run")
    .values({
      ...emptyRun,
      id: newId(started),
      operation,
      copy_kind: operation === "copy" ? kind : null,
      status: "done",
      busy: null,
      started_at: started.toISOString(),
      finished_at: started.toISOString(),
      reason: null,
      reason_params: null,
      is_notified: 1,
    })
    .execute();
};

// A setting of Administración, stored as param keeps it (value_e4).
export const setParam = async (db: Kysely<Database>, id: string, value: number): Promise<void> => {
  await db
    .insertInto("param")
    .values({ id, value_e4: value * 10_000, updated_at: new Date().toISOString() })
    .execute();
};

export const minutes = (count: number): number => count * 60_000;

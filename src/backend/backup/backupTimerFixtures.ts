// Tests only (plan C13): the backups' timer on testApp's invented database, with the clock and setTimeout faked (no
// real wait) and invented tasks that only count what they are asked: no copy nor Google ever runs.
import { vi } from "vitest";
import type { Kysely } from "kysely";
import type { BackupCopyKind, BackupOperation } from "@shared/backup/types";
import { securityLimits } from "@shared/security/securityLimits";
import { machineUptime } from "@backend/app/machineUptime";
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
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "Date", "performance"] });
  vi.setSystemTime(at(now));
  // The time that really passes goes with the timers, never with a jump of the clock (setSystemTime).
  vi.spyOn(machineUptime, "seconds").mockImplementation(
    () => 1_000_000 + Math.round(performance.now() / 1000),
  );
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

const clockText = (): string => new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 19);

export interface WritingBench extends TimerBench {
  // «12-14T11:00 frequent», in order.
  when: string[];
}

// Its tasks write their row, as the real ones do.
export const writingBench = async (now: string): Promise<WritingBench> => {
  const bench = await timerBench(now);
  const when: string[] = [];
  const does = (operation: "copy" | "test", what: string): Promise<void> => {
    // A timer gone mad ends here, not in a test that never does.
    if (when.length >= 200) return Promise.reject(new Error("The timer asked too many times."));
    when.push(`${clockText().slice(5, 16)} ${what}`);
    return ran(bench.db, { operation, startedAt: clockText() });
  };
  const tasks = {
    copy: (_: unknown, request: string) => does("copy", request),
    test: () => does("test", "test"),
  };
  return { ...bench, tasks, when };
};

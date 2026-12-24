// The backups' timer (RF-CF-09, RNF-28, ADR-0048 §6): one setTimeout until the next task (nextTask); when it fires it
// does what is due and arms again. Armed at start (onStart), where whatever passed its time is done at once, at the end
// of each task (every screen of the copies hears it: backupChanged), and by rearm when a setting or the shop's hours change. Why a timer, the last resort of RNF-28: the
// closing copy and the restore test fall when the shop has closed and no request arrives, so no event can carry them,
// and the first request of the next day leaves the afternoon uncopied all night. It sleeps until the hour: it never
// asks every so often. Not armed on a server without the copies configured, nor in preproduction, which makes none (RF-CF-23).
import type { BackupEnvironment } from "@shared/backup/backupEnvironment";
import { events } from "@backend/app/events";
import { copyTargetOf } from "./copyTarget";
import type { CopyContext } from "./copyRun";
import { nextTask, type BackupTask, type LastTasks } from "./nextTask";
import { runRestoreTest } from "./restoreTest";
import { runCopy } from "./runCopy";
import { timerInputs } from "./timerInputs";

// What the timer runs; tests pass invented ones.
export interface BackupTasks {
  copy: (context: CopyContext, request: "frequent" | "closing") => Promise<unknown>;
  test: (context: CopyContext) => Promise<unknown>;
}

const realTasks: BackupTasks = { copy: runCopy, test: runRestoreTest };

// setTimeout's longest wait (a longer one fires at once): a test due later is looked at again then.
const longestWait = 2_147_483_647;

interface Armed {
  context: CopyContext;
  environment: BackupEnvironment;
  tasks: BackupTasks;
  timeout: ReturnType<typeof setTimeout> | undefined;
  isRunning: boolean;
  // Each arming takes a turn; one that finds a newer turn when its reading ends gives way to it.
  turn: number;
  // What this server took care of, also when nothing was written (another instance held the slot).
  handled: LastTasks;
}

let armed: Armed | null = null;

const latest = (one: Date | null, other: Date | null): Date | null =>
  one && other ? (one > other ? one : other) : (one ?? other);

const run = async (timer: Armed, { task, now }: { task: BackupTask; now: Date }): Promise<void> => {
  timer.isRunning = true;
  try {
    await (task === "test" ? timer.tasks.test(timer.context) : timer.tasks.copy(timer.context, task));
  } catch (error) {
    console.error("A backup task failed:", error);
  }
  timer.handled[task === "test" ? "test" : "copy"] = now;
  timer.isRunning = false;
  await events.sendAll("backupChanged", {});
};

const arm = async (timer: Armed): Promise<void> => {
  const turn = ++timer.turn;
  clearTimeout(timer.timeout);
  const { context } = timer;
  const { schedule, last } = await timerInputs(context.db, timer.environment);
  const now = context.clock();
  const handled = {
    copy: latest(last.copy, timer.handled.copy),
    test: latest(last.test, timer.handled.test),
  };
  const next = nextTask(schedule, { now, last: handled });
  if (turn !== timer.turn || armed !== timer) return;
  const wait = next.at.getTime() - now.getTime();
  if (wait > 0) {
    const again = (): void => void armSafely(timer);
    timer.timeout = setTimeout(again, Math.min(wait, longestWait));
    timer.timeout.unref();
    return;
  }
  await run(timer, { task: next.task, now });
  await arm(timer);
};

// A reading that fails (the database closed) stops the timer until the next start, rather than retrying in a loop.
const armSafely = async (timer: Armed): Promise<void> => {
  try {
    await arm(timer);
  } catch (error) {
    console.error("The backups' timer stopped:", error);
  }
};

const start = (context: CopyContext, tasks: BackupTasks = realTasks): Promise<void> => {
  stop();
  const target = copyTargetOf(context.env);
  if (!target) return Promise.resolve();
  const handled = { copy: null, test: null };
  armed = {
    context,
    environment: target.environment,
    tasks,
    timeout: undefined,
    isRunning: false,
    turn: 0,
    handled,
  };
  return armSafely(armed);
};

// A running task arms again when it ends, with what is saved by then.
const rearm = (): Promise<void> => (armed && !armed.isRunning ? armSafely(armed) : Promise.resolve());

const stop = (): void => {
  clearTimeout(armed?.timeout);
  armed = null;
};

export const backupTimer = { start, rearm, stop };

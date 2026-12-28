// The backups' timer (RF-CF-09, RNF-28, ADR-0048 §6): one setTimeout until the next task (nextTask); when it fires it
// does what is due and arms again. Armed at start (onStart), where whatever passed its time is done at once, at the end
// of each task (every screen of the copies hears it: backupChanged), and by rearm when a setting or the shop's hours change. Why a timer, the last resort of RNF-28: the
// closing copy and the restore test fall when the shop has closed and no request arrives, so no event can carry them,
// and the first request of the next day leaves the afternoon uncopied all night. It sleeps until the hour: it never
// asks every so often; only after a failure it tries again in a few minutes. Not armed on a server without the copies configured, nor in preproduction, which makes none (RF-CF-23).
import type { BackupEnvironment } from "@shared/backup/backupEnvironment";
import { securityLimits } from "@shared/security/securityLimits";
import { events } from "@backend/app/events";
import { backupTurns } from "./backupTurns";
import { copyTargetOf } from "./copyTarget";
import type { CopyContext } from "./copyRun";
import { lastDone } from "./lastDone";
import { leftRuns } from "./leftRuns";
import { nextTask, type BackupTask, type LastTasks, type NextTask } from "./nextTask";
import { runRestoreTest } from "./restoreTest";
import { runCopy } from "./runCopy";
import { timerFailure } from "./timerFailure";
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
  // What was never done is owed from here on: counted from each waking, the first slot would always be the next one.
  startedAt: Date;
  // Its first failure since it last armed.
  failingSince: Date | null;
}

interface CopyDue {
  task: "frequent" | "closing";
  now: Date;
}

let armed: Armed | null = null;

// It counts as done before it runs: one that throws is not repeated, so it never holds the copies back.
const test = async (timer: Armed, now: Date): Promise<void> => {
  timer.handled.test = now;
  await backupTurns.take(timer.context, "test");
  await timer.tasks.test(timer.context);
};

// It counts as done once it ran, also when it failed into backup_run. One that could not even start throws, and its slot
// is still owed when the timer tries again (armSafely).
const copy = async (timer: Armed, { task, now }: CopyDue): Promise<void> => {
  await timer.tasks.copy(timer.context, task);
  await backupTurns.take(timer.context, "copy");
  timer.handled.copy = now;
};

const run = async (timer: Armed, { task, now }: { task: BackupTask; now: Date }): Promise<void> => {
  timer.isRunning = true;
  try {
    if (task === "test") await test(timer, now);
    else await copy(timer, { task, now });
  } finally {
    timer.isRunning = false;
    await events.sendAll("backupChanged", {});
  }
};

const sleep = (timer: Armed, ms: number): void => {
  clearTimeout(timer.timeout);
  timer.timeout = setTimeout(() => void armSafely(timer), Math.min(ms, longestWait));
  timer.timeout.unref();
};

// Not once stopped, nor while a newer arming runs a task: its end arms again.
const retryLater = (timer: Armed): void => {
  if (armed === timer && !timer.isRunning) sleep(timer, securityLimits.backupTimerRetryMinutes * 60_000);
};

const nextOf = async (timer: Armed, now: Date): Promise<NextTask> => {
  const { schedule, last } = await timerInputs(timer.context.db, timer.environment, now);
  // Started with the clock ahead, what was never done is owed from when it is back.
  if (timer.startedAt > now) timer.startedAt = now;
  return nextTask(schedule, { now, last: lastDone(last, timer.handled, now), since: timer.startedAt });
};

// Until its time and, once due, what is left of the least time between two (backupTurns).
const waitOf = ({ context }: Armed, { task, at }: NextTask, now: Date): Promise<number> => {
  const ms = at.getTime() - now.getTime();
  return ms > 0
    ? Promise.resolve(ms)
    : backupTurns.waitMs(context.db, task === "test" ? "test" : "copy", -ms / 1000);
};

const arm = async (timer: Armed): Promise<void> => {
  const turn = ++timer.turn;
  clearTimeout(timer.timeout);
  await leftRuns.free(timer.context);
  const now = timer.context.clock();
  const next = await nextOf(timer, now);
  const wait = await waitOf(timer, next, now);
  if (turn !== timer.turn || armed !== timer) return;
  if (wait > 0) return sleep(timer, wait);
  await run(timer, { task: next.task, now });
  await arm(timer);
};

// Whatever fails (the database locked for a while), the timer never stops: it tells it and arms again in a few minutes,
// when what passed its time is done at once (S5 SRV-6). RNF-28: only while it fails, and no event says the database
// is back.
const armSafely = async (timer: Armed): Promise<void> => {
  try {
    await arm(timer);
    timer.failingSince = null;
  } catch (error) {
    const now = timer.context.clock();
    if (!timer.failingSince || timer.failingSince > now) timer.failingSince = now;
    retryLater(timer);
    await timerFailure(timer.context, {
      environment: timer.environment,
      since: timer.failingSince,
      error,
    });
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
    startedAt: context.clock(),
    failingSince: null,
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

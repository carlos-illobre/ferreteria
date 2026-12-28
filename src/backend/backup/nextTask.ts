// The next task of the backups' timer (RF-CF-09, ADR-0048 §6), by Argentina's clock (ADR-0023 §5). The frequent copies
// go every N hours from the opening while the shop is open, but not within the closing's margin; the closing copy,
// every day at the closing plus the margin (with no hours at all, at securityLimits' time); the restore test, M
// minutes after the closing, every N days, always after the closing copy. A slot passed since the last run (the server
// down or deploying) is due at once: one copy makes up for every slot missed, the earliest one telling which.
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { addDays } from "@modules/es-ar/shared/addDays";
import { securityLimits } from "@shared/security/securityLimits";
import { shopClosingOf } from "@shared/shopHours/shopClosingOf";
import type { ShopHours } from "@shared/shopHours/shopHours";
import { shopTime } from "@shared/shopHours/shopTime";

export type BackupTask = "frequent" | "closing" | "test";

export type TimerSettings = Pick<
  BackupSettingValues,
  | "backupEveryHours"
  | "backupClosingCopy"
  | "backupClosingMinutes"
  | "backupTestEveryDays"
  | "backupTestMinutes"
>;

export interface TaskSchedule {
  hours: ShopHours;
  settings: TimerSettings;
}

// When each was last taken care of (its last run started), null if never: then it is owed from Moment.since on. One of
// after now is of a clock that was ahead and is back: it counts as never, or nothing would be done until then.
export interface LastTasks {
  copy: Date | null;
  test: Date | null;
}

export interface Moment {
  now: Date;
  last: LastTasks;
  // Since when the timer waits, for what was never done (S5 SRV-6): counted from now, the first slot would always be
  // the next one. The screen, which only looks, leaves it out.
  since?: Date;
}

export interface NextTask {
  task: BackupTask;
  // At or before now: due at once.
  at: Date;
}

const minuteMs = 60_000;
const dayMs = 86_400_000;
// Every slot comes back a week later: a copy missed longer ago is made up for by the ones of the last week.
const pastDays = 8;
// The restore test owed long ago is the one of the last two days.
const pastTestDays = 2;
const { hour, minute } = securityLimits.backupClosingFallbackTime;

const later = (instant: Date, minutes: number): Date => new Date(instant.getTime() + minutes * minuteMs);

// The closing of a day and whether the shop has hours at all.
const closingOf = (hours: ShopHours, day: string): { at: Date; hasHours: boolean } => {
  const at = shopClosingOf(hours, day);
  return at ? { at, hasHours: true } : { at: shopTime.instantOf(day, hour * 60 + minute), hasHours: false };
};

const closingCopyOf = ({ hours, settings }: TaskSchedule, day: string): Date => {
  const closing = closingOf(hours, day);
  return closing.hasHours ? later(closing.at, settings.backupClosingMinutes) : closing.at;
};

const frequentOf = ({ hours, settings }: TaskSchedule, day: string): NextTask[] => {
  const opening = hours[shopTime.weekdayOf(day)];
  if (!opening) return [];
  const margin = settings.backupClosingCopy === 1 ? settings.backupClosingMinutes : 0;
  const step = settings.backupEveryHours * 60;
  const slots: NextTask[] = [];
  for (let at = opening.opens + step; at + margin < opening.closes; at += step)
    slots.push({ task: "frequent", at: shopTime.instantOf(day, at) });
  return slots;
};

const copiesOf = (schedule: TaskSchedule, day: string): NextTask[] => {
  const closing: NextTask[] =
    schedule.settings.backupClosingCopy === 1 ? [{ task: "closing", at: closingCopyOf(schedule, day) }] : [];
  return [...frequentOf(schedule, day), ...closing];
};

// After the closing copy when it is made, even if its margin is longer than the test's minutes.
const testOf = (schedule: TaskSchedule, day: string): NextTask => {
  const { hours, settings } = schedule;
  const test = later(closingOf(hours, day).at, settings.backupTestMinutes);
  const copy = settings.backupClosingCopy === 1 ? closingCopyOf(schedule, day) : test;
  return { task: "test", at: test > copy ? test : copy };
};

// The earliest slot after an instant, among the days around it (a slot may fall past midnight).
const firstAfter = (
  slotsOf: (day: string) => NextTask[],
  { after, days }: { after: Date; days: number },
): NextTask | undefined => {
  const today = shopTime.dayOf(after);
  return Array.from({ length: days + 2 }, (_, offset) => slotsOf(addDays(today, offset - 1)))
    .flat()
    .filter(({ at }) => at > after)
    .sort((one, other) => one.at.getTime() - other.at.getTime())[0];
};

const notAhead = (last: Date | null, now: Date): Date | null => (last && last > now ? null : last);

const sinceOf = (
  last: Date | null,
  { now, days, since = now }: { now: Date; days: number; since?: Date | undefined },
): Date => {
  const oldest = new Date(now.getTime() - days * dayMs);
  if (!last) return since > now ? now : since;
  return last > oldest ? last : oldest;
};

// The next test: the first slot N days after the last one (N − 1 days after it ran, the slot after). Each day's slot
// is the closing plus the same minutes, so the days keep their order and the next day's always comes after.
const nextTest = (schedule: TaskSchedule, { now, last: { test: last }, since }: Moment): NextTask => {
  const ran = last && new Date(last.getTime() + (schedule.settings.backupTestEveryDays - 1) * dayMs);
  const after = sinceOf(ran, { now, days: pastTestDays, since });
  const day = shopTime.dayOf(after);
  const slot = (offset: number): NextTask => testOf(schedule, addDays(day, offset));
  return [slot(-1), slot(0)].find(({ at }) => at > after) ?? slot(1);
};

// The next copy (none when no slot falls in the week: no hours and no closing copy) and the next test, each on its
// own: «Copias de seguridad» shows both (RF-CF-12).
export const nextTasks = (
  schedule: TaskSchedule,
  { now, last: done, since }: Moment,
): { copy: NextTask | undefined; test: NextTask } => {
  const last = { copy: notAhead(done.copy, now), test: notAhead(done.test, now) };
  const after = sinceOf(last.copy, { now, days: pastDays, since });
  const copy = firstAfter((day) => copiesOf(schedule, day), { after, days: pastDays });
  return { copy, test: nextTest(schedule, { now, last, ...(since && { since }) }) };
};

// The copies first when a copy and the test fall together.
export const nextTask = (schedule: TaskSchedule, moment: Moment): NextTask => {
  const { copy, test } = nextTasks(schedule, moment);
  return copy && copy.at <= test.at ? copy : test;
};

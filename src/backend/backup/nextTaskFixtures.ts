// Tests only (plan C13): what the tables of the backups' next task share (RF-CF-09, ADR-0048 §6), in Argentina's time.
import { expect } from "vitest";
import { initialShopHours, type ShopHours } from "@shared/shopHours/shopHours";
import { nextTask, type BackupTask, type TimerSettings } from "./nextTask";

export const at = (text: string): Date => new Date(`${text}-03:00`);
export const closed: ShopHours = [null, null, null, null, null, null, null];
// ADR-0048 §8, production's initial values.
export const initial: TimerSettings = {
  backupEveryHours: 2,
  backupClosingCopy: 1,
  backupClosingMinutes: 15,
  backupTestEveryDays: 7,
  backupTestMinutes: 60,
};

export interface NextTaskCase {
  name: string;
  hours?: ShopHours;
  settings?: Partial<TimerSettings>;
  now: string;
  copy: string | null;
  // A test ran the Monday before, at its hour: the next one is due on 2026-12-14 at 18:00.
  test?: string | null;
  task: BackupTask;
  expected: string;
}

export const expectNext = ({ hours, settings, now, copy, test, task, expected }: NextTaskCase): void => {
  const schedule = { hours: hours ?? initialShopHours, settings: { ...initial, ...settings } };
  const last = {
    copy: copy === null ? null : at(copy),
    test: test === null ? null : at(test ?? "2026-12-07T18:00:00"),
  };
  expect(nextTask(schedule, { now: at(now), last })).toEqual({ task, at: at(expected) });
};

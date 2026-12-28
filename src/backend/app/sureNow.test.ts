// RNF-33 (CLK-3, CLK-7, CLK-8, CLK-10): what is deleted by its age goes only by a clock that has gone without a jump for as
// long as it is kept, a month at most; and it always comes to be sure again, with nobody using the application.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { storedFailures } from "./failuresFixtures";
import { knownClock, realTime } from "./sureClockFixtures";
import { sureNow } from "./sureNow";
import { testApp, type TestApp } from "./testApp";

const start = Date.parse("2026-12-16T15:00:00.000Z");
const day = 24;
const hoursAfter = (hours: number): Date => new Date(start + hours * 60 * 60 * 1000);

let app: TestApp;
let time: ReturnType<typeof realTime>;
beforeEach(async () => {
  app = await testApp();
  time = realTime();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

// Whether it is sure with the clock at that hour, for what is kept a day, a week and years.
const isSure = async (hours: number): Promise<boolean[]> => {
  const now = hoursAfter(hours);
  const sure: boolean[] = [];
  for (const kept of [1, 7, 3650]) sure.push((await sureNow(app.db, now, kept))?.getTime() === now.getTime());
  return sure;
};
const [none, short, week, all] = [
  [false, false, false],
  [true, false, false],
  [true, true, false],
  [true, true, true],
];

// The clock and the real time together, from an hour of the clock; what it says a day, a week and a month later.
const learnsFrom = async (clock: number): Promise<void> => {
  expect(await isSure(clock)).toEqual(none);
  time.pass(day);
  expect(await isSure(clock + day)).toEqual(short);
  time.pass(6 * day);
  expect(await isSure(clock + 7 * day)).toEqual(week);
  time.pass(23 * day - 1);
  expect(await isSure(clock + 30 * day - 1)).toEqual(week);
  time.pass(1);
  expect(await isSure(clock + 30 * day)).toEqual(all);
};

describe("a clock sure enough to delete by", () => {
  it("a new or a restored database learns it: a day, a week, a month", () => learnsFrom(0));

  it.each([
    ["ahead", 3650 * day],
    ["behind", -2190 * day],
  ])("CLK-8: a jump %s starts it again, and so does the return: never for ever", async (_, away) => {
    await knownClock(app.db, hoursAfter(0).toISOString());
    expect(await isSure(0)).toEqual(all);
    await learnsFrom(away);
    await learnsFrom(30 * day);
  });

  it("CLK-7: used once a month it is as sure as used every day", async () => {
    await knownClock(app.db, hoursAfter(0).toISOString());
    time.pass(31 * day);
    expect(await isSure(31 * day)).toEqual(all);
  });

  it("the machine off for up to a day is no jump; for longer, it is", async () => {
    await knownClock(app.db, hoursAfter(0).toISOString());
    time.restartMachine();
    expect(await isSure(23)).toEqual(all);
    time.restartMachine();
    expect(await isSure(23 + 2 * day)).toEqual(none);
  });

  it("CLK-10: the seconds of another process, a little behind, are not a machine that started again", async () => {
    await knownClock(app.db, hoursAfter(0).toISOString());
    time.pass(-1 / 3600);
    expect(await isSure(20)).toEqual(none);
  });

  const told = async (): Promise<unknown[]> =>
    (await storedFailures(app)).map(({ occurrences, data }) => [occurrences, data.where, data.message]);

  it("RF-AN-05: a jump of a day or more goes to Anomalías, once each, however many requests notice it", async () => {
    await knownClock(app.db, hoursAfter(0).toISOString());
    const text = (way: string): string =>
      `The server's clock went 400 days ${way} the time that passed. Check its date.`;
    const where = "tarea del día: reloj del servidor";
    await Promise.all([1, 2, 3].map(() => sureNow(app.db, hoursAfter(400 * day), 1)));
    time.pass(day);
    await sureNow(app.db, hoursAfter(401 * day), 1);
    expect(await told()).toEqual([[1, where, text("ahead of")]]);
    await sureNow(app.db, hoursAfter(day), 1);
    await sureNow(app.db, hoursAfter(day), 1);
    expect((await told()).at(-1)).toEqual([2, where, text("behind")]);
  });

  it("a new database, a small jump and a machine off for less than a day tell nothing", async () => {
    await isSure(0);
    await isSure(23);
    time.restartMachine();
    await isSure(23 + 20);
    expect(await told()).toEqual([]);
  });

  it("it is not written on every request", async () => {
    await knownClock(app.db, hoursAfter(0).toISOString());
    const update = vi.spyOn(app.db, "updateTable");
    time.pass(0.1);
    await sureNow(app.db, hoursAfter(0.1), 1);
    expect(update).not.toHaveBeenCalled();
    time.pass(0.1);
    await sureNow(app.db, hoursAfter(0.2), 1);
    expect(update).toHaveBeenCalledOnce();
  });
});

// RNF-33 (CLK-3, CLK-7): the date that rules what is deleted by its age never runs ahead of the time that really passed,
// however long the clock stays ahead, and always goes on, with nobody using the application.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
});
afterEach(() => vi.restoreAllMocks());

// What it says with the clock at that hour, for what is kept those days.
const says = async (hours: number, keptDays = 1): Promise<number | null> => {
  const sure = await sureNow(app.db, hoursAfter(hours), keptDays);
  return sure && (sure.getTime() - start) / (60 * 60 * 1000);
};

describe("the date that has surely come", () => {
  it.each([
    ["a day", 1, 1],
    ["a week", 7, 7],
    ["years", 3650, 30],
  ])(
    "a new or a restored database deletes nothing kept %s until it knows its clock for %i days",
    async (_, kept, needed) => {
      expect(await says(0, kept)).toBeNull();
      time.pass(needed * day - 1);
      expect(await says(needed * day - 1, kept)).toBeNull();
      time.pass(1);
      expect(await says(needed * day, kept)).toBe(needed * day);
    },
  );

  it("a clock gone ahead moves it only by the time that really passed, for however long; back on time, it is the clock's", async () => {
    await knownClock(app.db, hoursAfter(0).toISOString());
    const years = 10 * 365 * day;
    for (let month = 1; month <= 12; month += 1) {
      time.pass(30 * day);
      expect(await says(years + month * 30 * day, 3650)).toBe(month * 30 * day);
    }
    time.pass(day);
    expect(await says(361 * day)).toBe(361 * day);
    time.pass(day);
    expect(await says(2 * years)).toBe(362 * day);
  });

  it("a database born with the clock ahead follows it back, and a second jump does not run away either", async () => {
    await says(100 * day);
    time.pass(day);
    expect(await says(day)).toBe(day);
    time.pass(day);
    expect(await says(200 * day)).toBe(2 * day);
  });

  it("CLK-7: used once a month it is as sure as used every day", async () => {
    await knownClock(app.db, hoursAfter(0).toISOString());
    time.pass(31 * day);
    expect(await says(31 * day)).toBe(31 * day);
  });

  it("the machine restarted: up to a day off counts; more, only what it has been on, later but never sooner", async () => {
    await knownClock(app.db, hoursAfter(0).toISOString());
    time.restartMachine();
    expect(await says(20)).toBe(20);
    time.restartMachine();
    time.pass(-1 / 120);
    expect(await says(20 + 10 * day)).toBeCloseTo(20 + 30 / 3600, 3);
    time.pass(5);
    expect(await says(25 + 10 * day)).toBeCloseTo(25 + 30 / 3600, 3);
  });

  it("it is not written on every request", async () => {
    await knownClock(app.db, hoursAfter(0).toISOString());
    const insert = vi.spyOn(app.db, "insertInto");
    time.pass(0.1);
    expect(await says(0.1)).toBeCloseTo(0.1, 3);
    expect(insert).not.toHaveBeenCalled();
    time.pass(0.1);
    await says(0.2);
    expect(insert).toHaveBeenCalledOnce();
  });
});

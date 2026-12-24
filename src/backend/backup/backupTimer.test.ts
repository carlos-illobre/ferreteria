// RF-CF-09, RNF-28, ADR-0048 §6: the backups' timer, one setTimeout to the next task, with the clock fixed and the
// timers faked: nothing really waits and nothing asks every so often.
import { afterEach, describe, expect, it, vi } from "vitest";
import { events } from "@backend/app/events";
import { backupTimer } from "./backupTimer";
import { minutes, ran, setParam, timerBench } from "./backupTimerFixtures";

afterEach(() => {
  backupTimer.stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// 2026-12-14 is a Monday; the shop opens from 9 to 17 and production copies every 2 hours.
describe("the backups' timer (RF-CF-09, RNF-28)", () => {
  it("RNF-28: a single timer, asleep until the copy of 11, that never asks in between", async () => {
    const bench = await timerBench("2026-12-14T10:00:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:30:00" });
    const interval = vi.spyOn(globalThis, "setInterval");
    await backupTimer.start(bench.context, bench.tasks);
    await backupTimer.rearm();
    await backupTimer.rearm();
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(minutes(59));
    expect(bench.asked).toEqual([]);
    await vi.advanceTimersByTimeAsync(minutes(1));
    expect(bench.asked).toEqual(["frequent"]);
    expect(vi.getTimerCount()).toBe(1);
    expect(interval).not.toHaveBeenCalled();
  });

  it("RF-CF-12: when a task ends, every screen of the copies hears it and asks for the state again", async () => {
    const bench = await timerBench("2026-12-14T10:59:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:30:00" });
    const told = vi.spyOn(events, "sendAll");
    await backupTimer.start(bench.context, bench.tasks);
    await vi.advanceTimersByTimeAsync(minutes(1));
    expect(bench.asked).toEqual(["frequent"]);
    expect(told).toHaveBeenCalledExactlyOnceWith("backupChanged", {});
  });

  it("S5 SRV-6: on a new server (or after a restore), with nothing ever done, the first copies and test run", async () => {
    const bench = await timerBench("2026-12-14T10:00:00");
    await backupTimer.start(bench.context, bench.tasks);
    await vi.advanceTimersByTimeAsync(minutes(60));
    expect(bench.asked).toEqual(["frequent"]);
    await vi.advanceTimersByTimeAsync(minutes(7 * 60));
    expect(bench.asked).toEqual(["frequent", "frequent", "frequent", "closing", "test"]);
  });

  it("RF-CF-09: a copy that wrote nothing (another server held it) is not asked again at once", async () => {
    const bench = await timerBench("2026-12-14T10:59:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:30:00" });
    await backupTimer.start(bench.context, bench.tasks);
    await vi.advanceTimersByTimeAsync(minutes(2 * 60));
    expect(bench.asked).toEqual(["frequent"]);
  });

  it("ADR-0048 §6: the copy another server made at 13 counts: this one does not repeat it", async () => {
    const bench = await timerBench("2026-12-14T10:59:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:30:00" });
    await backupTimer.start(bench.context, bench.tasks);
    await vi.advanceTimersByTimeAsync(minutes(1));
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T13:00:00" });
    vi.setSystemTime(new Date("2026-12-14T16:00:30Z"));
    await backupTimer.rearm();
    expect(bench.asked).toEqual(["frequent"]);
  });

  it("RF-CF-09: the server down at 11: on start the copy runs at once, then it sleeps until 13", async () => {
    const bench = await timerBench("2026-12-14T12:30:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:00:00" });
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T11:30:00", kind: "manual" });
    await backupTimer.start(bench.context, bench.tasks);
    expect(bench.asked).toEqual(["frequent"]);
    await vi.advanceTimersByTimeAsync(minutes(30));
    expect(bench.asked).toEqual(["frequent", "frequent"]);
  });

  it("RF-CF-18: the closing copy at 17:15 and the restore test at 18, one after the other", async () => {
    const bench = await timerBench("2026-12-14T15:30:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T15:00:00" });
    await ran(bench.db, { operation: "test", startedAt: "2026-12-07T18:00:00" });
    await backupTimer.start(bench.context, bench.tasks);
    await vi.advanceTimersByTimeAsync(minutes(2 * 60 + 30));
    expect(bench.asked).toEqual(["closing", "test"]);
  });

  it("RF-CF-04: a setting changed arms again: every 3 hours, nothing at 11 and the copy at 12", async () => {
    const bench = await timerBench("2026-12-14T10:00:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:30:00" });
    await backupTimer.start(bench.context, bench.tasks);
    await setParam(bench.db, "backupEveryHours", 3);
    await backupTimer.rearm();
    await vi.advanceTimersByTimeAsync(minutes(60));
    expect(bench.asked).toEqual([]);
    await vi.advanceTimersByTimeAsync(minutes(60));
    expect(bench.asked).toEqual(["frequent"]);
  });

  it("RF-CF-04: the shop's hours changed arm again: closing at 12, the closing copy at 12:15", async () => {
    const bench = await timerBench("2026-12-14T10:00:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:30:00" });
    await backupTimer.start(bench.context, bench.tasks);
    await setParam(bench.db, "shopCloses0", 12 * 60);
    await backupTimer.rearm();
    await vi.advanceTimersByTimeAsync(minutes(2 * 60 + 15));
    expect(bench.asked).toEqual(["frequent", "closing"]);
  });

  it("CU-20: without the copies configured, no timer is armed", async () => {
    const bench = await timerBench("2026-12-14T12:30:00", {});
    await backupTimer.start(bench.context, bench.tasks);
    await backupTimer.rearm();
    expect(vi.getTimerCount()).toBe(0);
    expect(bench.asked).toEqual([]);
  });
});

// RF-CF-09, RNF-28, ADR-0048 §6: the backups' timer when something goes wrong or overlaps: a task that fails, the
// database gone, a change while a copy runs, a wait longer than setTimeout takes. Timers and clock faked.
import { afterEach, describe, expect, it, vi } from "vitest";
import { backupTimer } from "./backupTimer";
import { minutes, ran, setParam, timerBench } from "./backupTimerFixtures";

afterEach(() => {
  backupTimer.stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const shut = (): void => undefined;

describe("the backups' timer, at its edges (RF-CF-09)", () => {
  it("RF-CF-09: a task that fails is logged and the timer stays armed for the next one", async () => {
    const bench = await timerBench("2026-12-14T12:30:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:00:00" });
    const logged = vi.spyOn(console, "error").mockImplementation(shut);
    const failing = { ...bench.tasks, copy: () => Promise.reject(new Error("invented")) };
    await backupTimer.start(bench.context, failing);
    expect(logged).toHaveBeenCalledWith("A backup task failed:", expect.any(Error));
    expect(vi.getTimerCount()).toBe(1);
  });

  it("RF-CF-09: the database gone, the timer stops rather than retrying in a loop", async () => {
    const bench = await timerBench("2026-12-14T12:30:00");
    await bench.db.destroy();
    const logged = vi.spyOn(console, "error").mockImplementation(shut);
    await backupTimer.start(bench.context, bench.tasks);
    expect(logged).toHaveBeenCalledWith("The backups' timer stopped:", expect.any(Error));
    expect(vi.getTimerCount()).toBe(0);
  });

  it("RF-CF-09: a change while a copy runs waits for it; the copy's end arms with the new setting", async () => {
    const bench = await timerBench("2026-12-14T12:30:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:00:00" });
    let finish = shut;
    const slow = { ...bench.tasks, copy: () => new Promise<void>((done) => (finish = done)) };
    const started = backupTimer.start(bench.context, slow);
    await vi.advanceTimersByTimeAsync(0);
    await setParam(bench.db, "backupEveryHours", 3);
    await backupTimer.rearm();
    expect(vi.getTimerCount()).toBe(0);
    finish();
    await started;
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(minutes(30));
    expect(vi.getTimerCount()).toBe(1);
  });

  it("RF-CF-09: stopped while a copy runs, nothing is armed when it ends", async () => {
    const bench = await timerBench("2026-12-14T12:30:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:00:00" });
    let finish = shut;
    const slow = { ...bench.tasks, copy: () => new Promise<void>((done) => (finish = done)) };
    const started = backupTimer.start(bench.context, slow);
    await vi.advanceTimersByTimeAsync(0);
    backupTimer.stop();
    finish();
    await started;
    expect(vi.getTimerCount()).toBe(0);
  });

  it("RF-CF-09: two armings at once leave one timer", async () => {
    const bench = await timerBench("2026-12-14T10:00:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:30:00" });
    await Promise.all([backupTimer.start(bench.context, bench.tasks), backupTimer.rearm()]);
    expect(vi.getTimerCount()).toBe(1);
  });

  it("RNF-28: a test 30 days ahead sleeps setTimeout's longest and, waking early, only arms again", async () => {
    const bench = await timerBench("2026-12-14T10:00:00");
    for (const day of [0, 1, 2, 3, 4]) await setParam(bench.db, `shopCloses${String(day)}`, 0);
    await setParam(bench.db, "backupClosingCopy", 0);
    await setParam(bench.db, "backupTestEveryDays", 30);
    await ran(bench.db, { operation: "test", startedAt: "2026-12-14T10:00:00" });
    await backupTimer.start(bench.context, bench.tasks);
    await vi.advanceTimersByTimeAsync(2_147_483_647);
    expect(bench.asked).toEqual([]);
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(minutes(6 * 24 * 60));
    expect(bench.asked).toEqual(["test"]);
  });
});

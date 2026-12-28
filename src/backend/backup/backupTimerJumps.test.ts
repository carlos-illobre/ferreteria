// RF-CF-09, RF-CF-18, RNF-33 (CLK-1, CLK-2): the backups' timer with a server clock that jumps, over several days: one copy
// and one test per slot, none twice, and they go on when the clock is back. The invented tasks write their row, as the real ones do.
import { afterEach, describe, expect, it, vi } from "vitest";
import { storedFailures } from "@backend/app/failuresFixtures";
import { backupTimer } from "./backupTimer";
import { at, minutes, ran, writingBench } from "./backupTimerFixtures";

afterEach(() => {
  backupTimer.stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const jumpTo = async (clock: string): Promise<void> => {
  vi.setSystemTime(at(clock));
  await backupTimer.rearm();
};
const monday = [
  "12-14T11:00 frequent",
  "12-14T13:00 frequent",
  "12-14T15:00 frequent",
  "12-14T17:15 closing",
];
const tuesday = monday.map((slot) => slot.replace("12-14", "12-15"));

// 2026-12-14 is a Monday; the shop opens from 9 to 17 and production copies every 2 hours.
describe("the backups' timer when the clock jumps", () => {
  it("CLK-1: a year ahead, a copy and a test there and back: one per slot from then on, for days", async () => {
    const bench = await writingBench("2026-12-14T10:00:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:30:00" });
    await ran(bench.db, { operation: "test", startedAt: "2026-12-13T18:00:00" });
    await backupTimer.start(bench.context, bench.tasks);
    await jumpTo("2027-12-14T13:00:30");
    expect(bench.when.splice(0)).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(minutes(5));
    await jumpTo("2026-12-14T10:10:00");
    await vi.advanceTimersByTimeAsync(minutes(36 * 60));
    expect(bench.when).toEqual([...monday, ...tuesday]);
    expect(await storedFailures(bench)).toEqual([]);
  });

  it("CLK-1: three hours ahead for one copy: the slot of 13, already dated there, is the only one it takes", async () => {
    const bench = await writingBench("2026-12-14T10:00:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:30:00" });
    await ran(bench.db, { operation: "test", startedAt: "2026-12-13T18:00:00" });
    await backupTimer.start(bench.context, bench.tasks);
    await jumpTo("2026-12-14T13:00:30");
    expect(bench.when.splice(0)).toEqual(["12-14T13:00 frequent"]);
    await vi.advanceTimersByTimeAsync(minutes(5));
    await jumpTo("2026-12-14T10:10:00");
    await vi.advanceTimersByTimeAsync(minutes(36 * 60));
    expect(bench.when).toEqual([...monday.filter((slot) => !slot.includes("T13:00")), ...tuesday]);
  });

  it("CLK-1: a test dated ahead: one at its hour, and the next a week later", async () => {
    const bench = await writingBench("2026-12-14T17:30:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T17:20:00" });
    await ran(bench.db, { operation: "test", startedAt: "2027-12-14T18:00:00" });
    await backupTimer.start(bench.context, bench.tasks);
    await vi.advanceTimersByTimeAsync(minutes(8 * 24 * 60));
    expect(bench.when.filter((what) => what.endsWith("test"))).toEqual([
      "12-14T18:00 test",
      "12-21T18:00 test",
    ]);
  });

  it("CLK-1: the application started again after the clock is back: one per slot too", async () => {
    const bench = await writingBench("2026-12-14T10:05:00");
    await ran(bench.db, { operation: "copy", startedAt: "2027-12-14T10:30:00" });
    await ran(bench.db, { operation: "test", startedAt: "2027-12-14T18:30:00" });
    for (let hours = 0; hours < 24; hours += 1) {
      await backupTimer.start(bench.context, bench.tasks);
      await vi.advanceTimersByTimeAsync(minutes(60));
    }
    expect(bench.when).toEqual([...monday, "12-14T18:00 test"]);
  });

  it("CLK-1: a correction of two minutes back right after a copy does not repeat it", async () => {
    const bench = await writingBench("2026-12-14T10:59:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:30:00" });
    await backupTimer.start(bench.context, bench.tasks);
    await vi.advanceTimersByTimeAsync(minutes(1));
    await jumpTo("2026-12-14T10:58:00");
    await vi.advanceTimersByTimeAsync(minutes(3 * 60));
    expect(bench.when).toEqual(monday.slice(0, 2));
  });

  it("CLK-2: started with the clock ahead, once back it makes every copy, from the next slot", async () => {
    const bench = await writingBench("2027-12-14T10:00:00");
    await backupTimer.start(bench.context, bench.tasks);
    await jumpTo("2026-12-14T10:05:00");
    await vi.advanceTimersByTimeAsync(minutes(32 * 60));
    expect(bench.when).toEqual([...monday, "12-14T18:00 test", ...tuesday]);
  });
});

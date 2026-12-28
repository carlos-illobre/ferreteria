// RF-CF-09, RNF-33 (CLK-1): whatever makes the backups' timer ask, never two copies sooner than backupFloorMinutes that
// really passed, over a restart too, and it is told in Anomalías when it goes on.
import { afterEach, describe, expect, it, vi } from "vitest";
import { storedFailures } from "@backend/app/failuresFixtures";
import { machineUptime } from "@backend/app/machineUptime";
import { backupTimer } from "./backupTimer";
import { at, minutes, ran, setParam, writingBench } from "./backupTimerFixtures";
import * as inputs from "./timerInputs";

vi.mock("./timerInputs", { spy: true });

afterEach(() => {
  vi.mocked(inputs.timerInputs).mockRestore();
  backupTimer.stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the floor under the backups' timer", () => {
  it("CLK-1: a timer gone mad copies once, then each time later, up to one a day, and it goes to Anomalías", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const bench = await writingBench("2026-12-14T10:00:00");
    const actual = await vi.importActual<typeof inputs>("./timerInputs");
    vi.mocked(inputs.timerInputs).mockImplementation(async (...asked) => ({
      ...(await actual.timerInputs(...asked)),
      last: { copy: at("2026-12-07T09:00:00"), test: at("2026-12-14T08:00:00") },
    }));
    // Also of what it did itself: the clock goes back ten minutes with each copy.
    let clock = at("2026-12-14T12:00:00").getTime();
    bench.context.clock = () => new Date(clock);
    const made: number[] = [];
    const started = performance.now();
    const copy = async (): Promise<void> => {
      made.push(Math.round((performance.now() - started) / 60_000));
      clock -= minutes(10);
    };
    await backupTimer.start(bench.context, { ...bench.tasks, copy });
    await vi.advanceTimersByTimeAsync(minutes(4 * 24 * 60));
    expect(made).toEqual([0, 30, 60, 120, 240, 480, 960, 1920, 3360, 4800]);
    expect(await storedFailures(bench)).toMatchObject([
      { type: "serverError", occurrences: 8, data: { where: "copias de seguridad" } },
    ]);
  });

  it("CLK-1: starting the application again does not get round it, nor does starting the machine", async () => {
    const bench = await writingBench("2026-12-14T12:30:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:00:00" });
    await backupTimer.start(bench.context, bench.tasks);
    expect(bench.when).toHaveLength(1);
    await bench.db.deleteFrom("backup_run").execute();
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:00:00" });
    for (let times = 0; times < 5; times += 1) {
      await backupTimer.start(bench.context, bench.tasks);
      await vi.advanceTimersByTimeAsync(minutes(5));
    }
    expect(bench.when).toHaveLength(1);
    // The seconds of another process, a little behind, are not a machine that started again.
    await bench.db.updateTable("backup_turn").set({ uptime_s: 900_000_000 }).execute();
    await backupTimer.start(bench.context, bench.tasks);
    expect(bench.when).toHaveLength(1);
    // This one did, and has been on for days: more than any floor.
    await bench.db.updateTable("backup_turn").set({ boot_id: "another" }).execute();
    await backupTimer.start(bench.context, bench.tasks);
    expect(bench.when).toHaveLength(2);
  });

  it.each([3, 5, 8])(
    "after %i in a row, with everything right again, every slot is copied at its time",
    async (held) => {
      const bench = await writingBench("2026-12-14T08:00:00");
      await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T07:55:00" });
      await ran(bench.db, { operation: "test", startedAt: "2026-12-14T07:00:00" });
      const turn = { operation: "copy" as const, is_waiting: 0 as const, held };
      await bench.db
        .insertInto("backup_turn")
        .values({ ...turn, boot_id: machineUptime.boot(), uptime_s: machineUptime.seconds() })
        .execute();
      await backupTimer.start(bench.context, bench.tasks);
      await vi.advanceTimersByTimeAsync(minutes(24 * 60));
      expect(bench.when).toEqual([
        "12-14T11:00 frequent",
        "12-14T13:00 frequent",
        "12-14T15:00 frequent",
        "12-14T17:15 closing",
      ]);
      expect(await storedFailures(bench)).toEqual([]);
    },
  );

  it("RF-CF-09: a copy made up for late just before a slot only puts that one off, and nothing is told", async () => {
    const bench = await writingBench("2026-12-14T12:45:00");
    await setParam(bench.db, "backupEveryHours", 1);
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:00:00" });
    await ran(bench.db, { operation: "test", startedAt: "2026-12-14T08:00:00" });
    await backupTimer.start(bench.context, bench.tasks);
    await vi.advanceTimersByTimeAsync(minutes(3 * 60));
    expect(bench.when).toEqual([
      "12-14T12:45 frequent",
      "12-14T13:15 frequent",
      "12-14T14:00 frequent",
      "12-14T15:00 frequent",
    ]);
    expect(await storedFailures(bench)).toEqual([]);
  });
});

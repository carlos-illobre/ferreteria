// RF-CF-09, RF-CF-10, RNF-33 (CLK-1, CLK-2, CLK-5, CLK-6): the whole story of a clock that jumps, with the real copies and tests in
// the invented Drive, driven by the timer: a month of normal days, a jump of more than a year, three days so, the return,
// and another month. The copies kept are at every step the ones there would be without it.
import { afterEach, expect, it, vi } from "vitest";
import { storedFailures } from "@backend/app/failuresFixtures";
import { machineUptime } from "@backend/app/machineUptime";
import { backupTimer } from "./backupTimer";
import { at } from "./backupTimerFixtures";
import { addSupplier, copyBench, type CopyBench } from "./copyFixtures";
import { runRestoreTest } from "./restoreTest";
import { copyRuns } from "./retentionFixtures";
import { runCopy } from "./runCopy";

const hourMs = 60 * 60 * 1000;
// Taken before the timers are faked: the files and the checksums of a real copy take real turns.
const realTurn = (): Promise<void> => new Promise((done) => setImmediate(done));

afterEach(() => {
  backupTimer.stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// The timer armed again: its copy or its test ended.
const settled = async (): Promise<void> => {
  while (vi.getTimerCount() === 0) await realTurn();
};

// The clock and the time that really passes, together, an hour at a time.
const live = async (days: number): Promise<void> => {
  for (let hour = 0; hour < days * 24; hour += 1) {
    await vi.advanceTimersByTimeAsync(hourMs);
    await settled();
  }
};

const jumpTo = async (clock: string): Promise<void> => {
  vi.setSystemTime(at(clock));
  void backupTimer.rearm();
  await settled();
};

const kept = (bench: CopyBench): string[] =>
  bench
    .copies()
    .map(({ name }) => name.slice(19))
    .filter((name) => name.endsWith(".db.gz"))
    .map((name) => name.replace(".db.gz", ""))
    .sort();

it(
  "RNF-33: a month, a jump ahead, three days so, the return and another month",
  { timeout: 120_000 },
  async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const bench = await copyBench();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance"] });
    vi.setSystemTime(at("2026-11-02T08:00:00"));
    vi.spyOn(machineUptime, "seconds").mockImplementation(
      () => 1_000_000 + Math.round(performance.now() / 1000),
    );
    bench.context.clock = () => new Date();
    let changes = 0;
    const tasks = {
      copy: async (...asked: Parameters<typeof runCopy>) => {
        await addSupplier(bench, `s${(changes += 1)}`);
        return runCopy(...asked);
      },
      test: runRestoreTest,
    };
    await backupTimer.start(bench.context, tasks);
    const at20 = (day: string, kind = "diaria"): string => `${day}T2015Z-${kind}`;

    await live(30);
    const month = [at20("2026-11-28"), at20("2026-11-29"), at20("2026-11-30", "semanal"), at20("2026-12-01")];
    expect([kept(bench), changes]).toEqual([month, 30]);

    await jumpTo("2028-01-10T08:00:00");
    await live(3);
    const ahead = [
      "2028-01-10T1100Z-semanal",
      ...["2028-01-10", "2028-01-11", "2028-01-12"].map((day) => at20(day)),
    ];
    expect([kept(bench), changes]).toEqual([ahead, 34]);

    // Back: one copy at once, for the slots missed, and those dated ahead are the first to go.
    await jumpTo("2026-12-05T08:00:00");
    const back = "2026-12-05T1100Z-diaria";
    expect([kept(bench), changes]).toEqual([[back, ahead[0], ahead[2], ahead[3]], 35]);
    await live(1);
    expect([kept(bench), changes]).toEqual([[back, at20("2026-12-05"), ahead[0], ahead[3]], 36]);
    await live(6);
    const week = [
      at20("2026-12-07", "semanal"),
      ...["2026-12-09", "2026-12-10", "2026-12-11"].map((day) => at20(day)),
    ];
    expect([kept(bench), changes]).toEqual([week, 42]);

    await live(24);
    const end = [
      ...["2027-01-01", "2027-01-02", "2027-01-03"].map((day) => at20(day)),
      at20("2027-01-04", "semanal"),
    ];
    expect([kept(bench), changes]).toEqual([end, 66]);
    const tests = await bench.db
      .selectFrom("backup_run")
      .select("started_at")
      .where("operation", "=", "test")
      .where("status", "=", "done")
      .execute();
    // One a week, and the one owed when the clock jumped.
    const mondays = [
      ...["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30"],
      ...["2028-01-10", "2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28", "2027-01-04"],
    ];
    expect(tests.map(({ started_at }) => started_at.slice(0, 10))).toEqual(mondays);
    // Only the two jumps are told: nothing of the timer.
    expect(await storedFailures(bench)).toMatchObject([
      { occurrences: 2, data: { where: "tarea del día: reloj del servidor" } },
    ]);
    expect((await copyRuns(bench)).filter(({ missing_at }) => missing_at !== null)).toEqual([]);
  },
);

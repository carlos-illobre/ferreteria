// S5 SRV-6, RF-CF-09, RF-CF-13, RNF-28 (ADR-0048 §6): the backups' timer when something fails: it never stops for good,
// it tells it in Anomalías, and once changes have gone uncopied too long it opens the approved «Hay cambios sin
// copiar». Timers and clock faked.
import { afterEach, describe, expect, it, vi } from "vitest";
import { storedFailures } from "@backend/app/failuresFixtures";
import { newId } from "@backend/app/newId";
import { openedAnomalies } from "./backupAnomalyFixtures";
import { backupTimer } from "./backupTimer";
import { at, minutes, ran, timerBench, type TimerBench } from "./backupTimerFixtures";
import * as inputs from "./timerInputs";

vi.mock("./timerInputs", { spy: true });

const recover = (): void => void vi.mocked(inputs.timerInputs).mockRestore();

afterEach(() => {
  recover();
  backupTimer.stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const shut = (): void => undefined;
const locked = new Error("database is locked");
const failReading = (): void => void vi.mocked(inputs.timerInputs).mockRejectedValue(locked);

// 2026-12-14 is a Monday; the shop opens from 9 to 17 and production copies every 2 hours.
const benchAt = async (now: string): Promise<TimerBench> => {
  const bench = await timerBench(now);
  await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T09:00:00" });
  // A copy that went well always has its sums.
  await bench.db.updateTable("backup_run").set({ raw_sha256: "suma", size_bytes: 1 }).execute();
  vi.spyOn(console, "error").mockImplementation(shut);
  return bench;
};

const someoneDid = async ({ db }: TimerBench, instant: string): Promise<void> => {
  await db
    .insertInto("audit_entry")
    .values({
      ...{ id: newId(at(instant)), seq: 1, at: at(instant).toISOString(), user_id: "u", route: "", type: "" },
      ...{ session_ref: null, device: null, ip: null, device_at: null, type_group: "", reasons: "[]" },
      ...{ outcome: "done", outcome_code: null, summary: null, prev_hash: "", hash: "" },
    })
    .execute();
};

describe("the backups' timer when it fails", () => {
  it("S5 SRV-6: the database locked while arming: it tries again in minutes and makes the copy that passed", async () => {
    const bench = await benchAt("2026-12-14T10:58:00");
    failReading();
    await backupTimer.start(bench.context, bench.tasks);
    expect([bench.asked, vi.getTimerCount()]).toEqual([[], 1]);
    await vi.advanceTimersByTimeAsync(minutes(5));
    expect([bench.asked, vi.getTimerCount()]).toEqual([[], 1]);
    recover();
    await vi.advanceTimersByTimeAsync(minutes(5));
    expect(bench.asked).toEqual(["frequent"]);
    expect(vi.getTimerCount()).toBe(1);
  });

  it("S5 SRV-6, RF-AN-05: it is told in Anomalías, one with how many times", async () => {
    const bench = await benchAt("2026-12-14T10:00:00");
    failReading();
    await backupTimer.start(bench.context, bench.tasks);
    await vi.advanceTimersByTimeAsync(minutes(5));
    expect(await storedFailures(bench)).toMatchObject([
      { occurrences: 2, data: { where: "copias de seguridad", message: "database is locked" } },
    ]);
  });

  it("S5 SRV-6: with the database gone it keeps trying, only every few minutes, and never throws", async () => {
    const bench = await benchAt("2026-12-14T10:00:00");
    await bench.db.destroy();
    await backupTimer.start(bench.context, bench.tasks);
    await vi.advanceTimersByTimeAsync(minutes(20));
    expect(
      vi.mocked(console.error).mock.calls.filter(([text]) => String(text).includes("timer")),
    ).toHaveLength(5);
    expect(vi.getTimerCount()).toBe(1);
  });

  it("S5 SRV-6: stopped while it fails, it does not try again", async () => {
    const bench = await benchAt("2026-12-14T10:00:00");
    failReading();
    const starting = backupTimer.start(bench.context, bench.tasks);
    backupTimer.stop();
    await starting;
    expect(vi.getTimerCount()).toBe(0);
  });

  it("S5 SRV-6, RF-CF-13: uncopied for as long as the setting, with changes, it opens «Hay cambios sin copiar», once", async () => {
    const bench = await benchAt("2026-12-14T10:00:00");
    await someoneDid(bench, "2026-12-14T10:30:00");
    failReading();
    await backupTimer.start(bench.context, bench.tasks);
    await vi.advanceTimersByTimeAsync(minutes(3 * 60 + 55));
    expect(await openedAnomalies(bench.db)).toEqual([]);
    await vi.advanceTimersByTimeAsync(minutes(30));
    const lastGoodAt = at("2026-12-14T09:00:00").toISOString();
    expect(await openedAnomalies(bench.db)).toEqual([
      { type: "backupUncopied", data: { hours: 5, alertHours: 4, lastGoodAt } },
    ]);
  });

  it("S5 SRV-6, RF-CF-13: nobody did anything since the last good copy: no change is left uncopied", async () => {
    const bench = await benchAt("2026-12-14T10:00:00");
    failReading();
    await backupTimer.start(bench.context, bench.tasks);
    await vi.advanceTimersByTimeAsync(minutes(6 * 60));
    expect(await openedAnomalies(bench.db)).toEqual([]);
  });
});

describe("a task that throws", () => {
  it("S5 SRV-6: a copy that could not even start is tried again in minutes, not at the next slot", async () => {
    const bench = await benchAt("2026-12-14T12:30:00");
    const copy = vi.fn(bench.tasks.copy).mockRejectedValueOnce(locked);
    await backupTimer.start(bench.context, { ...bench.tasks, copy });
    expect(copy).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(minutes(5));
    expect(bench.asked).toEqual(["frequent"]);
    expect(await storedFailures(bench)).toMatchObject([{ occurrences: 1 }]);
  });

  it("S5 SRV-6: also the very first copy", async () => {
    const bench = await timerBench("2026-12-14T10:58:00");
    vi.spyOn(console, "error").mockImplementation(shut);
    const copy = vi.fn(bench.tasks.copy).mockRejectedValueOnce(locked);
    await backupTimer.start(bench.context, { ...bench.tasks, copy });
    await vi.advanceTimersByTimeAsync(minutes(7));
    expect(bench.asked).toEqual(["frequent"]);
  });

  it("S5 SRV-6: a restore test that throws is not repeated, and the copies go on", async () => {
    const bench = await benchAt("2026-12-14T17:58:00");
    await ran(bench.db, { operation: "copy", startedAt: "2026-12-14T17:15:00" });
    await ran(bench.db, { operation: "test", startedAt: "2026-12-07T18:00:00" });
    const test = vi.fn(() => Promise.reject(locked));
    await backupTimer.start(bench.context, { ...bench.tasks, test });
    await vi.advanceTimersByTimeAsync(minutes(18 * 60));
    expect(test).toHaveBeenCalledTimes(1);
    expect(bench.asked).toEqual(["frequent"]);
  });
});

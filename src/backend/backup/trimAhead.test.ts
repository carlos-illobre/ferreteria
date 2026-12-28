// RF-CF-10, ADR-0048 §7 (S4 SRV-15): a clock gone ahead takes out no annual copy, however many days it stays so: only the
// days run, used every day, vouch for the ten years.
import { afterEach, expect, it, vi } from "vitest";
import { ranEveryDay } from "@backend/app/daysRunFixtures";
import { copyBench, type CopyBench } from "./copyFixtures";
import { closing, copyRuns } from "./retentionFixtures";

afterEach(() => vi.unstubAllEnvs());

const annualGone = async (bench: CopyBench): Promise<boolean> => {
  const runs = await copyRuns(bench);
  return runs[0]?.trashed_at !== null;
};

// The first closing copy as an annual one whose years ended.
const withAnnualOver = async (): Promise<CopyBench> => {
  const bench = await copyBench();
  await closing(bench, 21);
  await bench.db
    .updateTable("backup_run")
    .set({
      copy_kind: "anual",
      started_at: "2016-12-21T23:15:00.000Z",
      keep_until: "2026-12-21T23:15:00.000Z",
    })
    .execute();
  return bench;
};

it("RF-CF-10: ahead, that day and the next ones, the annual stays; with a month of days run, it goes", async () => {
  const bench = await withAnnualOver();
  await ranEveryDay(bench.db, "2016-12-22T15:00:00.000Z");
  await closing(bench, 22);
  await ranEveryDay(bench.db, "2026-12-23T15:00:00.000Z", 1);
  await closing(bench, 23);
  expect(await annualGone(bench)).toBe(false);
  await ranEveryDay(bench.db, "2026-12-24T15:00:00.000Z");
  await closing(bench, 24);
  expect(await annualGone(bench)).toBe(true);
});

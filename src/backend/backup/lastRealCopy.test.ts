// RF-CF-09, RF-CF-18, RNF-33 (CLK-6): with a copy dated ahead (the clock was ahead and is back), the last good one is the
// last of now: «sin cambios» works again, and the restore test tries it.
import { expect, it } from "vitest";
import { sureNow } from "@backend/app/sureNow";
import { addSupplier, copyBench } from "./copyFixtures";
import { lastGoodCopy } from "./lastGoodCopy";
import { closing } from "./retentionFixtures";
import { runCopy } from "./runCopy";
import { testedCopies } from "./testedCopies";

const ahead = "2027-12-26T23:15:00.000Z";

it("CLK-6: the first copy after the return, and then none while nothing changes", async () => {
  const bench = await copyBench();
  await closing(bench, 21);
  await addSupplier(bench, "ahead");
  bench.setNow(ahead);
  await runCopy(bench.context, "closing");
  const last = async (now: string) => {
    const [tested] = await testedCopies(bench.db, { now: new Date(now), slots: [1] });
    return [(await lastGoodCopy(bench.db, new Date(now)))?.finishedAt, tested?.startedAt];
  };
  expect(await last(ahead)).toEqual([ahead, ahead]);
  await addSupplier(bench, "after");
  // The first request after the return notices the jump: its anomaly is a change of the data too.
  await sureNow(bench.db, new Date("2026-12-22T09:59:00.000Z"), 1);
  const outcomes: string[] = [];
  for (const hour of ["10", "12", "14", "16"]) {
    bench.setNow(`2026-12-22T${hour}:00:00.000Z`);
    outcomes.push(await runCopy(bench.context, "frequent"));
  }
  expect(outcomes).toEqual(["done", "unchanged", "unchanged", "unchanged"]);
  const first = "2026-12-22T10:00:00.000Z";
  expect(await last("2026-12-22T17:00:00.000Z")).toEqual([first, first]);
});

it("RNF-33: with only copies dated ahead, the last of them is the last good one", async () => {
  const bench = await copyBench();
  bench.setNow(ahead);
  await runCopy(bench.context, "closing");
  const now = new Date("2026-12-22T10:00:00.000Z");
  expect((await lastGoodCopy(bench.db, now))?.finishedAt).toBe(ahead);
  expect((await testedCopies(bench.db, { now, slots: [1] })).map(({ startedAt }) => startedAt)).toEqual([
    ahead,
  ]);
});

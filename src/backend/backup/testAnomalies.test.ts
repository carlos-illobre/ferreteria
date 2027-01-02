// RF-CF-13, RF-CF-18, ADR-0048 §10 and §11.10 (plan C17): the anomalies of the restore test: each copy that would not
// be restored, a test that stopped before saying so and one slower than the setting; and what goes wrong after a good
// copy opens none.
import { expect, it } from "vitest";
import { openedAnomalies } from "./backupAnomalyFixtures";
import { copyBench, type CopyBench } from "./copyFixtures";
import { runRestoreTest } from "./restoreTest";
import { annualAt, benchWithCopies, fileNamed } from "./restoreTestFixtures";
import { alerts } from "./retentionFixtures";
import { runCopy } from "./runCopy";

const startedAt = "2026-12-21T04:00:00.000Z";

const ofTests = async (bench: CopyBench) =>
  (await openedAnomalies(bench.db)).filter(({ type }) => type.startsWith("backupTest"));

it("RF-CF-18: each copy that would not be restored opens its own, saying which and why", async () => {
  const bench = await benchWithCopies({ older: true });
  for (const gz of fileNamed(bench, ".db.gz")) gz.bytes = Buffer.from("otra cosa");
  await runRestoreTest(bench.context);
  const failed = { isCopyBad: true, startedAt, reason: "testDownloadChanged" };
  expect(await ofTests(bench)).toEqual([
    { type: "backupTestFailed", data: { ...failed, copyKind: "anual", copyAt: annualAt } },
    { type: "backupTestFailed", data: { ...failed, copyKind: "diaria", copyAt: "2026-12-20T06:00:30.000Z" } },
  ]);
});

it("RF-CF-18, ADR-0048 §8: a test that could not start for lack of space says how much there was", async () => {
  const bench = await benchWithCopies();
  bench.context.freeSpace = async () => 3.2;
  expect(await runRestoreTest(bench.context)).toBe("failed");
  const room = { freePercent: 3, neededPercent: 10 };
  expect(await ofTests(bench)).toEqual([
    { type: "backupTestFailed", data: { isCopyBad: false, startedAt, reason: "noSpace", room } },
  ]);
});

it("RF-CF-18: a test that Drive stopped opens one, and one cut by Google the same as in a copy", async () => {
  const bench = await benchWithCopies();
  bench.drive.fail("network", { times: 4, on: "alt=media" });
  await runRestoreTest(bench.context);
  bench.setNow("2026-12-22T04:00:00.000Z");
  bench.drive.revoked = true;
  await runRestoreTest(bench.context);
  expect((await openedAnomalies(bench.db)).slice(-2)).toEqual([
    { type: "backupTestFailed", data: { isCopyBad: false, startedAt, reason: "unreachable", room: null } },
    { type: "backupDriveCut", data: { drive: 1 } },
  ]);
});

it("RF-CF-18: a test slower than the setting opens one with how long it took", async () => {
  const bench = await benchWithCopies();
  const { fetch } = bench.drive;
  bench.context.google.fetch = async (input, init) => {
    if (String(input).includes("alt=media")) bench.setNow("2026-12-21T06:05:00.000Z");
    return fetch(input, init);
  };
  await runRestoreTest(bench.context);
  expect(await ofTests(bench)).toEqual([
    { type: "backupTestSlow", data: { startedAt, minutes: 125, alertMinutes: expect.any(Number) } },
  ]);
});

it("ADR-0048 §9.4: Drive failing when looking at the folder after a good copy is no failed copy: it opens none", async () => {
  const bench = await copyBench();
  const { fetch } = bench.drive;
  bench.context.google.fetch = async (input, init) =>
    String(input).includes("/files?") && bench.copies().length === 2
      ? Response.json({ error: "invalid" }, { status: 400 })
      : fetch(input, init);
  expect(await runCopy(bench.context, "manual")).toBe("done");
  expect(await alerts(bench)).toMatchObject([{ reason: "driveRefused" }]);
  expect(await openedAnomalies(bench.db)).toEqual([]);
});

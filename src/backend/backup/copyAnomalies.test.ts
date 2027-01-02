// RF-CF-13, RF-AN-03, ADR-0048 §11.10 (plan C17): each failure of a copy opens its anomaly, once per case: a
// copy that stopped, changes left uncopied, a size that jumps, a copy gone from Drive and Drive cut by Google.
import { describe, expect, it } from "vitest";
import { openedAnomalies } from "./backupAnomalyFixtures";
import { addSupplier, copyBench, type CopyBench } from "./copyFixtures";
import { onStart } from "./onStart";
import { closing, copyRuns } from "./retentionFixtures";
import { runCopy } from "./runCopy";
import { startBackupRun } from "./startBackupRun";

const firstAt = "2026-12-16T15:00:00.000Z";
const at = async (bench: CopyBench, instant: string): Promise<string> => {
  bench.setNow(instant);
  return runCopy(bench.context, "manual");
};

// Two copies, the first one good and the second one another size.
const resized = async (from: number, to: number): Promise<CopyBench> => {
  const bench = await copyBench();
  const add = async (count: number): Promise<void> => {
    for (let n = 0; n < count; n += 1) await addSupplier(bench, `p-${n}`, crypto.randomUUID().repeat(4));
  };
  await add(from);
  await at(bench, firstAt);
  await bench.db.deleteFrom("supplier").execute();
  await add(to);
  await at(bench, "2026-12-16T17:00:00.000Z");
  return bench;
};

describe("the anomalies of a copy", () => {
  it("RF-CF-13: a copy that fails opens one each time, with why and the last good copy", async () => {
    const bench = await copyBench();
    await at(bench, firstAt);
    bench.context.freeSpace = async () => 7.9;
    await at(bench, "2026-12-16T17:00:00.000Z");
    bench.context.freeSpace = async () => 50;
    bench.drive.files.delete(bench.folderId);
    await at(bench, "2026-12-16T19:00:00.000Z");
    expect(await openedAnomalies(bench.db)).toEqual([
      {
        type: "backupCopyFailed",
        data: {
          startedAt: "2026-12-16T17:00:00.000Z",
          reason: "noSpace",
          room: { freePercent: 7, neededPercent: 10 },
          lastGoodAt: firstAt,
        },
      },
      {
        type: "backupCopyFailed",
        data: {
          startedAt: "2026-12-16T19:00:00.000Z",
          reason: "folderMissing",
          room: null,
          lastGoodAt: firstAt,
        },
      },
    ]);
  });

  it("RF-CF-13: Google cutting Drive opens its own; then, not connected, one anomaly until a copy goes well", async () => {
    const bench = await copyBench();
    bench.drive.revoked = true;
    await at(bench, firstAt);
    await at(bench, "2026-12-16T17:00:00.000Z");
    await at(bench, "2026-12-16T19:00:00.000Z");
    expect(await openedAnomalies(bench.db)).toEqual([
      { type: "backupDriveCut", data: { drive: 1 } },
      {
        type: "backupCopyFailed",
        data: {
          startedAt: "2026-12-16T17:00:00.000Z",
          reason: "notConnected",
          room: null,
          lastGoodAt: null,
        },
      },
    ]);
    expect((await copyRuns(bench)).length).toBe(3);
  });

  it("RF-CF-13: changes left uncopied longer than the setting open one, until a copy goes well", async () => {
    const bench = await copyBench();
    await at(bench, firstAt);
    await addSupplier(bench, "proveedor-1");
    bench.drive.changesUploads = true;
    await at(bench, "2026-12-17T16:00:00.000Z");
    await at(bench, "2026-12-17T18:00:00.000Z");
    const uncopied = (await openedAnomalies(bench.db)).filter(({ type }) => type === "backupUncopied");
    expect(uncopied).toEqual([
      { type: "backupUncopied", data: { hours: 25, alertHours: 24, lastGoodAt: firstAt } },
    ]);
  });

  it.each([
    [400, 0, true],
    [0, 400, false],
  ])(
    "RF-CF-13: a copy whose size jumps opens one with both sizes (%i to %i)",
    async (from, to, isSmaller) => {
      const [opened] = await openedAnomalies((await resized(from, to)).db);
      const { beforeBytes, bytes, ...rest } = opened?.data as { beforeBytes: number; bytes: number };
      expect([opened?.type, bytes < beforeBytes]).toEqual(["backupSizeJump", isSmaller]);
      expect(rest).toEqual({ startedAt: "2026-12-16T17:00:00.000Z", percent: expect.any(Number) });
    },
  );

  it("RF-CF-13: a copy gone from Drive opens one that says which, not its id nor its name in Drive", async () => {
    const bench = await copyBench();
    await closing(bench, 21);
    const [gone] = await copyRuns(bench);
    bench.drive.files.delete(String(gone?.drive_file_id));
    await closing(bench, 22);
    await closing(bench, 23);
    const copyAt = "2026-12-21T23:15:00.000Z";
    const seenAt = "2026-12-22T23:15:00.000Z";
    expect(await openedAnomalies(bench.db)).toEqual([
      { type: "backupCopyMissing", data: { copyKind: "semanal", copyAt, seenAt, drive: 1 } },
    ]);
  });

  it("RF-CF-13: a copy halfway when the server stopped opens one at the next start, once", async () => {
    const bench = await copyBench();
    await startBackupRun(bench.db, {
      run: { operation: "copy", copyKind: "diaria" },
      now: new Date(firstAt),
    });
    await onStart(bench.context);
    await onStart(bench.context);
    const data = { startedAt: firstAt, reason: "interrupted", room: null, lastGoodAt: null };
    expect(await openedAnomalies(bench.db)).toEqual([{ type: "backupCopyFailed", data }]);
  });
});

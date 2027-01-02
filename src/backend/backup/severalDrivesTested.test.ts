// RF-CF-31, RF-CF-18, ADR-0048 §16: with several Google Drives, the restore test takes the copies from any that answers.
import { rmSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addSupplier } from "./copyFixtures";
import { keptCopies } from "./keptCopies";
import { runRestoreTest } from "./restoreTest";
import { testRuns } from "./restoreTestFixtures";
import { runCopy } from "./runCopy";
import { twoDrives, type TwoDrives } from "./severalDrivesFixtures";
import { testedCopies } from "./testedCopies";

afterEach(() => void vi.restoreAllMocks());

const gz = (files: { name: string; id: string }[]) => files.filter(({ name }) => name.endsWith(".db.gz"));
const isGone = (bench: TwoDrives): void => bench.drive.fail("network", { times: 100 });

describe("the restore test with several Google Drives", () => {
  const made = async (): Promise<[TwoDrives, string]> => {
    const bench = await twoDrives();
    bench.setNow("2026-12-20T06:00:30.000Z");
    await runCopy(bench.context, "manual");
    await addSupplier(bench, "a");
    return [bench, String(gz(bench.copies())[0]?.name)];
  };

  it("RNF-33: of two copies of the same instant, the test takes the last one written", async () => {
    const [bench] = await made();
    await runCopy(bench.context, "manual");
    const [tested] = await testedCopies(bench.db, { now: new Date("2026-12-21T00:00:00Z"), slots: [1, 2] });
    const ids = (await keptCopies(bench.db)).map(({ id }) => id).sort();
    expect(tested?.id).toBe(ids.at(-1));
  });

  it("RF-CF-18: the test takes the copies from whichever answers, and starts by another each time", async () => {
    const [bench] = await made();
    bench.setNow("2026-12-21T04:00:00.000Z");
    const downloads = (drive: TwoDrives["drive"]) =>
      drive.calls.filter((call) => call.includes("alt=media")).length;
    const seen = downloads(bench.second);
    expect(await runRestoreTest(bench.context)).toBe("done");
    expect(downloads(bench.second)).toBe(seen);
    expect(await runRestoreTest(bench.context)).toBe("done");
    expect(downloads(bench.second)).toBeGreaterThan(seen);
    bench.second.fail("network", { times: 100 });
    expect(await runRestoreTest(bench.context)).toBe("done");
    expect(await runRestoreTest(bench.context)).toBe("done");
  });

  it("RF-CF-18: a copy that is bad in the second says it was there", async () => {
    const [bench] = await made();
    isGone(bench);
    for (const file of gz(bench.secondCopies()))
      (file as unknown as { bytes: Buffer }).bytes = Buffer.from("x");
    expect(await runRestoreTest(bench.context)).toBe("failed");
    expect((await testRuns(bench))[0]?.reason_params).toContain("(en Google Drive 2)");
  });

  it("RF-CF-18: with none that answers it fails with why; cut, they are disconnected", async () => {
    const [bench] = await made();
    bench.drive.revoked = bench.second.revoked = true;
    expect(await runRestoreTest(bench.context)).toBe("failed");
    expect((await testRuns(bench))[0]?.reason).toBe("accessCut");
    expect(await runRestoreTest(bench.context)).toBe("failed");
    expect(await runRestoreTest(bench.context)).toBe("failed");
    expect((await testRuns(bench)).map(({ reason }) => reason)).toContain("notConnected");
    rmSync(bench.dataDir, { recursive: true });
  });
});

// RF-CF-13, ADR-0048 §2, §6, §9 and §10 (plan C11): a restore test that cannot run fails with its reason, frees the
// slot and leaves nothing in data/restore-test/; one that has nothing to test or is not configured does not start.
import { afterEach, describe, expect, it, vi } from "vitest";
import { readSecret, secretsDirOf } from "@backend/app/secretFiles";
import * as check from "./checkCopy";
import { copyBench, leftovers } from "./copyFixtures";
import { runRestoreTest } from "./restoreTest";
import { benchWithCopies, testRuns } from "./restoreTestFixtures";
import { startBackupRun } from "./startBackupRun";

vi.mock("./checkCopy", { spy: true });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("runRestoreTest, when it cannot test", () => {
  it("ADR-0048 §9: Drive out of reach after its retries fails the test with that reason", async () => {
    const bench = await benchWithCopies();
    bench.drive.fail("network", { times: 4, on: "alt=media" });
    expect(await runRestoreTest(bench.context)).toBe("failed");
    expect(await testRuns(bench)).toMatchObject([{ status: "failed", busy: null, reason: "unreachable" }]);
    expect(leftovers(bench)).toEqual([]);
  });

  it("ADR-0048 §10: anything else that stops it fails the test, frees the slot and leaves nothing", async () => {
    const bench = await benchWithCopies();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(check.checkCopy).mockRejectedValueOnce(new Error("Something unexpected."));
    expect(await runRestoreTest(bench.context)).toBe("failed");
    expect(await testRuns(bench)).toMatchObject([{ status: "failed", busy: null, reason: "testFailed" }]);
    expect(leftovers(bench)).toEqual([]);
  });

  it("ADR-0048 §3: Drive cut by Google fails the test and disconnects it, its token's file gone", async () => {
    const bench = await benchWithCopies();
    bench.drive.revoked = true;
    expect(await runRestoreTest(bench.context)).toBe("failed");
    expect(await testRuns(bench)).toMatchObject([{ status: "failed", reason: "accessCut" }]);
    expect(await readSecret(secretsDirOf(bench.context.filesDir), "drive-token", {})).toBeUndefined();
  });

  it("ADR-0048 §3: any other failure keeps the token", async () => {
    const bench = await benchWithCopies();
    await bench.db.updateTable("backup_drive").set({ folder_id: null }).execute();
    await runRestoreTest(bench.context);
    expect(await readSecret(secretsDirOf(bench.context.filesDir), "drive-token", {})).toBeDefined();
  });

  it("CU-20: without the folder saved, Drive is not connected", async () => {
    const bench = await benchWithCopies();
    await bench.db.updateTable("backup_drive").set({ folder_id: null }).execute();
    expect(await runRestoreTest(bench.context)).toBe("failed");
    expect(await testRuns(bench)).toMatchObject([{ status: "failed", reason: "notConnected" }]);
  });

  it("ADR-0048 §6: while a copy runs, the test does not start", async () => {
    const bench = await benchWithCopies();
    await startBackupRun(bench.db, {
      run: { operation: "copy", copyKind: "frecuente" },
      now: new Date("2026-12-21T03:59:00.000Z"),
    });
    expect(await runRestoreTest(bench.context)).toBe("busy");
    expect(await testRuns(bench)).toEqual([]);
  });

  it("RF-CF-18: without a good copy there is nothing to test", async () => {
    const bench = await copyBench();
    const calls = bench.drive.calls.length;
    expect(await runRestoreTest(bench.context)).toBe("noCopies");
    expect(bench.drive.calls).toHaveLength(calls);
  });

  it("ADR-0048 §2: without BACKUP_APP or BACKUP_ENVIRONMENT the copies are not configured", async () => {
    const bench = await benchWithCopies();
    const env = { ...bench.context.env, BACKUP_APP: "" };
    expect(await runRestoreTest({ ...bench.context, env })).toBe("unconfigured");
    expect(await testRuns(bench)).toEqual([]);
  });
});

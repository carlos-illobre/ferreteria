// RF-CF-13, RF-CF-23, RF-AN-01, ADR-0043 (plan C17): what the anomalies of the copies store has nothing secret; one that
// cannot be opened never breaks the copy; and preproduction opens none.
import { afterEach, describe, expect, it, vi } from "vitest";
import * as anomalies from "@backend/app/openAnomaly";
import { openedAnomalies } from "./backupAnomalyFixtures";
import { copyBench, type CopyBench } from "./copyFixtures";
import { fakeAccessToken, fakeRefreshToken } from "./drive/driveFixtures";
import { onStart } from "./onStart";
import { closing, copyRuns } from "./retentionFixtures";
import { runCopy } from "./runCopy";
import { startBackupRun } from "./startBackupRun";

vi.mock("@backend/app/openAnomaly", { spy: true });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

const firstAt = "2026-12-16T15:00:00.000Z";
const at = async (bench: CopyBench, instant: string): Promise<string> => {
  bench.setNow(instant);
  return runCopy(bench.context, "manual");
};

it("RF-CF-13, ADR-0043: nothing stored has a token, an id of Drive nor a path", async () => {
  const bench = await copyBench();
  await at(bench, firstAt);
  const [good] = await copyRuns(bench);
  bench.drive.files.delete(String(good?.drive_file_id));
  await at(bench, "2026-12-16T16:00:00.000Z");
  bench.context.google.fetch = () => Promise.reject(new Error(`${fakeRefreshToken} ${bench.dataDir}`));
  await at(bench, "2026-12-16T17:00:00.000Z");
  const rows = JSON.stringify(await bench.db.selectFrom("anomaly").selectAll().execute());
  expect(rows).toContain("backupCopyMissing");
  expect(rows).toContain("unreachable");
  const secrets = [fakeRefreshToken, fakeAccessToken, bench.folderId, good?.drive_file_id, bench.dataDir];
  for (const secret of secrets) expect(rows).not.toContain(String(secret));
});

describe("what goes wrong while opening one", () => {
  const broken = (): void => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(anomalies.openAnomaly).mockRejectedValue(new Error("the anomalies' table is gone"));
  };

  it("RF-AN-01: a copy that went well stays so, and one that failed still ends with its reason", async () => {
    const bench = await copyBench();
    await closing(bench, 21);
    const [gone] = await copyRuns(bench);
    bench.drive.files.delete(String(gone?.drive_file_id));
    broken();
    expect(await closing(bench, 22)).toBe("done");
    bench.drive.changesUploads = true;
    expect(await closing(bench, 23)).toBe("failed");
    const ended = await bench.db
      .selectFrom("backup_run")
      .select(["status", "busy", "reason"])
      .where("operation", "=", "copy")
      .orderBy("started_at")
      .execute();
    expect(ended.slice(1)).toEqual([
      { status: "done", busy: null, reason: null },
      { status: "failed", busy: null, reason: "uploadChanged" },
    ]);
    expect(console.error).toHaveBeenCalledWith(
      "The anomaly of a backup problem could not be opened:",
      expect.any(Error),
    );
  });
});

it("RF-CF-23: preproduction opens none, not even of a copy left halfway before it was preproduction", async () => {
  vi.stubEnv("BACKUP_ENVIRONMENT", "preproduccion");
  const bench = await copyBench();
  await startBackupRun(bench.db, { run: { operation: "copy", copyKind: "diaria" }, now: new Date(firstAt) });
  await onStart(bench.context);
  expect((await copyRuns(bench)).length).toBe(1);
  expect(await openedAnomalies(bench.db)).toEqual([]);
});

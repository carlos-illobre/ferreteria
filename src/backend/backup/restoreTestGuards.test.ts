// RF-CF-18, ADR-0048 §2, §8 and §10 (S2, the backups' security audit): the restore test checks what the .json says
// of the copy against this server before decompressing it, the copy against the SHA-256 backup_run keeps, the free
// space before downloading, and never decompresses more than the copy's size.
import { describe, expect, it } from "vitest";
import { leftovers, type CopyBench } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { runRestoreTest } from "./restoreTest";
import {
  benchWithCopies,
  daily,
  editManifest,
  fileNamed,
  swapInDrive,
  testRuns,
} from "./restoreTestFixtures";

const downloads = (bench: CopyBench): string[] =>
  bench.drive.calls.filter((call) => call.includes("alt=media"));

const failedWith = async (bench: CopyBench, reason: string, params: object): Promise<void> => {
  expect(await runRestoreTest(bench.context)).toBe("failed");
  expect(await testRuns(bench)).toMatchObject([
    { operation: "test", status: "failed", busy: null, reason, reason_params: JSON.stringify(params) },
  ]);
  expect(leftovers(bench)).toEqual([]);
};

const spoilManifest = (bench: CopyBench, edit: (manifest: Record<string, unknown>) => void): void =>
  editManifest(fileNamed(bench, ".json")[0] as FakeDriveFile, edit);

describe("runRestoreTest, its guards", () => {
  it.each([
    ["environment", "produccion"],
    ["app", "otra-app"],
  ])(
    "ADR-0048 §2 and §10 (S2 report 1 SRV-1, report 2 SRV-3): a .json whose %s is not this server's fails as changed",
    async (field, value) => {
      const bench = await benchWithCopies();
      spoilManifest(bench, (manifest) => (manifest[field] = value));
      await failedWith(bench, "testDownloadChanged", { copy: daily });
    },
  );

  it("ADR-0048 §4 and §10 (S2 report 1 SRV-1): a .json of another format does not pass", async () => {
    const bench = await benchWithCopies();
    spoilManifest(bench, (manifest) => (manifest["format"] = 2));
    await failedWith(bench, "testDamaged", { copy: daily });
  });

  it("ADR-0048 §10 (S2 report 2 SRV-1): a copy swapped in Drive with a .json to match fails as changed", async () => {
    const bench = await benchWithCopies();
    swapInDrive(bench);
    await failedWith(bench, "testDownloadChanged", { copy: daily });
  });

  it("ADR-0048 §10 (S2 report 2 SRV-2): a copy that decompresses past its .json's size does not pass", async () => {
    const bench = await benchWithCopies();
    spoilManifest(bench, (manifest) => (manifest["rawBytes"] = 4096));
    await failedWith(bench, "testDamaged", { copy: daily });
  });

  it("ADR-0048 §10, securityLimits.restoreDatabaseBytes (S2 report 2 SRV-2): nor one past the host's cap", async () => {
    const bench = await benchWithCopies();
    bench.context = { ...bench.context, restoreBytes: 4096 };
    await failedWith(bench, "testDamaged", { copy: daily });
  });

  it("ADR-0048 §8 and §10 (S2 report 2 SRV-2): without the copies' free space it downloads nothing and fails", async () => {
    const bench = await benchWithCopies();
    const asked: string[] = [];
    bench.context.freeSpace = async (dir) => (asked.push(dir), 9.5);
    const downloaded = downloads(bench).length;
    await failedWith(bench, "noSpace", {});
    expect(downloads(bench)).toHaveLength(downloaded);
    expect(asked).toEqual([bench.dataDir]);
  });
});

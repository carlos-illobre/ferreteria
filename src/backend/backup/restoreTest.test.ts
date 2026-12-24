// RF-CF-18, ADR-0048 §10 (plan C11): the restore test downloads the last good copy and the oldest one kept from the
// invented Drive (never Google), checks each in data/restore-test/ and leaves nothing there; a copy that fails ends
// the test saying which and why.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { leftovers, type CopyBench } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { runRestoreTest } from "./restoreTest";
import { annualAt, benchWithCopies, daily, editManifest, fileNamed, testRuns } from "./restoreTestFixtures";

const downloads = (bench: CopyBench): string[] =>
  bench.drive.calls.filter((call) => call.includes("alt=media"));

const failedWith = async (bench: CopyBench, reason: string, copy: string): Promise<void> => {
  expect(await runRestoreTest(bench.context)).toBe("failed");
  expect(await testRuns(bench)).toMatchObject([
    { operation: "test", status: "failed", busy: null, reason, reason_params: JSON.stringify({ copy }) },
  ]);
  expect(leftovers(bench)).toEqual([]);
};

describe("runRestoreTest", () => {
  it("RF-CF-18: a sound copy passes, and nothing stays in data/restore-test/", async () => {
    const bench = await benchWithCopies();
    expect(await runRestoreTest(bench.context)).toBe("done");
    expect(await testRuns(bench)).toEqual([
      {
        operation: "test",
        status: "done",
        busy: null,
        reason: null,
        reason_params: null,
        started_at: "2026-12-21T04:00:00.000Z",
        finished_at: "2026-12-21T04:00:00.000Z",
      },
    ]);
    expect(leftovers(bench)).toEqual([]);
  });

  it("RF-CF-18: when the last good copy is also the oldest kept, it is tested once", async () => {
    const bench = await benchWithCopies();
    const [gz] = fileNamed(bench, ".db.gz") as [FakeDriveFile];
    await runRestoreTest(bench.context);
    expect(downloads(bench).filter((call) => call.includes(`/${gz.id}?`))).toHaveLength(1);
  });

  it("RF-CF-18: it tests the oldest copy kept too, saying which failed", async () => {
    const bench = await benchWithCopies({ older: true });
    const [annual] = fileNamed(bench, ".db.gz") as [FakeDriveFile];
    annual.bytes = Buffer.from("otra cosa");
    await failedWith(bench, "testDownloadChanged", "La copia anual de 2025");
  });

  it("RF-CF-18: a copy sent to the trash is not tested", async () => {
    const bench = await benchWithCopies({ older: true });
    await bench.db
      .updateTable("backup_run")
      .set({ trashed_at: "2026-12-20T13:00:00.000Z" })
      .where("started_at", "=", annualAt)
      .execute();
    const [annual] = fileNamed(bench, ".db.gz") as [FakeDriveFile];
    annual.bytes = Buffer.from("otra cosa");
    expect(await runRestoreTest(bench.context)).toBe("done");
    expect(downloads(bench).some((call) => call.includes(`/${annual.id}?`))).toBe(false);
  });

  it("RF-CF-18: a copy with a bad checksum fails, saying which", async () => {
    const bench = await benchWithCopies();
    const [gz] = fileNamed(bench, ".db.gz") as [FakeDriveFile];
    gz.bytes = Buffer.concat([gz.bytes, Buffer.from("x")]);
    await failedWith(bench, "testDownloadChanged", daily);
  });

  it("RF-CF-18: a copy with fewer rows than its .json says fails", async () => {
    const bench = await benchWithCopies();
    const [json] = fileNamed(bench, ".json") as [FakeDriveFile];
    editManifest(json, (manifest) => {
      const rows = manifest["rows"] as Record<string, number>;
      rows["supplier"] = Number(rows["supplier"]) + 1;
    });
    await failedWith(bench, "testRowsChanged", daily);
  });

  it("ADR-0048 §10: a copy with another last migration than its .json says fails", async () => {
    const bench = await benchWithCopies();
    const [json] = fileNamed(bench, ".json") as [FakeDriveFile];
    editManifest(json, (manifest) => (manifest["migration"] = "209912312359_otra"));
    await failedWith(bench, "testRowsChanged", daily);
  });

  it.each([
    ["is not JSON", (json: FakeDriveFile) => (json.bytes = Buffer.from("{"))],
    [
      "lacks its checksum",
      (json: FakeDriveFile) => editManifest(json, (manifest) => delete manifest["sha256"]),
    ],
    [
      "names a table the copy lacks",
      (json: FakeDriveFile) =>
        editManifest(json, (manifest) => ((manifest["rows"] as Record<string, number>)["otra_tabla"] = 0)),
    ],
  ])("RF-CF-18: a copy whose .json %s does not pass", async (_, spoil) => {
    const bench = await benchWithCopies();
    spoil(fileNamed(bench, ".json")[0] as FakeDriveFile);
    await failedWith(bench, "testDamaged", daily);
  });

  it("RF-CF-18: a copy without its .json in Drive does not pass", async () => {
    const bench = await benchWithCopies();
    (fileNamed(bench, ".json")[0] as FakeDriveFile).trashed = true;
    await failedWith(bench, "testDamaged", daily);
  });

  it("RF-CF-18: a copy whose file is not a database does not pass, though its checksum matches", async () => {
    const bench = await benchWithCopies();
    const [gz] = fileNamed(bench, ".db.gz") as [FakeDriveFile];
    const [json] = fileNamed(bench, ".json") as [FakeDriveFile];
    gz.bytes = Buffer.from("no es una copia");
    const sha256 = createHash("sha256").update(gz.bytes).digest("hex");
    editManifest(json, (manifest) => (manifest["sha256"] = sha256));
    await bench.db.updateTable("backup_run").set({ sha256 }).where("drive_file_id", "=", gz.id).execute();
    await failedWith(bench, "testDamaged", daily);
  });
});

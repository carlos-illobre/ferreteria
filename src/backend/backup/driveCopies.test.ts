// RF-CF-13, ADR-0048 §9.4 and §11.6 (plan C10): after each good copy, the folder's list against backup_run: a copy
// missing from Drive, and backup_run made again from Drive after a restore (pruebas: 3 dailies and 1 weekly kept).
import { describe, expect, it } from "vitest";
import { copyBench } from "./copyFixtures";
import { alerts, closing, copyRuns } from "./retentionFixtures";

describe("Drive's copies against backup_run", () => {
  it("RF-CF-13: a copy gone from Drive that the app did not take out is told once, and no longer counts", async () => {
    const bench = await copyBench();
    await closing(bench, 21);
    const [gone] = await copyRuns(bench);
    bench.drive.files.delete(String(gone?.drive_file_id));
    await closing(bench, 22);
    await closing(bench, 23);
    expect(await alerts(bench)).toEqual([
      {
        reason: "copyMissing",
        reason_params: JSON.stringify({
          name: "ferrebress-pruebas-2026-12-21T2315Z-semanal.db.gz",
          drive: 1,
        }),
      },
    ]);
    expect((await copyRuns(bench))[0]?.missing_at).toBe("2026-12-22T23:15:00.000Z");
  });

  it("ADR-0048 §9.4: after a restore backup_run is made again from Drive, and the retention counts those copies", async () => {
    const bench = await copyBench();
    for (const day of [21, 22, 23, 24]) await closing(bench, day);
    const before = await copyRuns(bench);
    await bench.db.deleteFrom("backup_run").execute();
    await closing(bench, 25);
    const after = await copyRuns(bench);
    expect(after.map(({ copy_kind, started_at }) => [copy_kind, started_at])).toEqual([
      ...before.map(({ copy_kind, started_at }) => [copy_kind, started_at]),
      ["semanal", "2026-12-25T23:15:00.000Z"],
    ]);
    expect(after.map(({ trashed_at }) => trashed_at !== null)).toEqual([true, false, false, false, false]);
    expect(await alerts(bench)).toEqual([]);
    const rebuilt = await bench.db
      .selectFrom("backup_run")
      .select(["sha256", "raw_sha256", "keep_count", "size_bytes"])
      .where("started_at", "=", "2026-12-22T23:15:00.000Z")
      .executeTakeFirstOrThrow();
    expect(rebuilt).toMatchObject({
      keep_count: 3,
      sha256: expect.any(String),
      raw_sha256: expect.any(String),
    });
  });

  it("ADR-0048 §9.4: a copy made again from Drive without its appProperties, or with odd ones, keeps what it can", async () => {
    const bench = await copyBench();
    const file = {
      mimeType: "application/gzip",
      bytes: Buffer.from("x"),
      trashed: false,
      parents: [bench.folderId],
    };
    const name = (day: number) => `ferrebress-pruebas-2026-12-${day}T2315Z-diaria.db.gz`;
    bench.drive.files.set("vieja-1", { ...file, id: "vieja-1", name: name(10), appProperties: {} });
    const odd = { keepCount: "muchas", keepUntil: "nunca" };
    bench.drive.files.set("vieja-2", { ...file, id: "vieja-2", name: name(11), appProperties: odd });
    const annual = "ferrebress-pruebas-2026-01-01T2315Z-anual.db.gz";
    const until = { keepUntil: "2036-01-01T23:15:00.000Z" };
    bench.drive.files.set("vieja-3", { ...file, id: "vieja-3", name: annual, appProperties: until });
    await closing(bench, 21);
    const rebuilt = await bench.db
      .selectFrom("backup_run")
      .select(["sha256", "raw_sha256", "keep_count", "keep_until"])
      .where("drive_file_id", "in", ["vieja-1", "vieja-2", "vieja-3"])
      .orderBy("started_at")
      .execute();
    const none = { sha256: null, raw_sha256: null, keep_count: null, keep_until: null };
    expect(rebuilt).toEqual([{ ...none, keep_until: until.keepUntil }, none, none]);
  });
});

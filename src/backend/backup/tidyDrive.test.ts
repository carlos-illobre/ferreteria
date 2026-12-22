// RF-CF-10, RF-CF-13, ADR-0048 §7, §9.4, §9.5 and §11.6 (plan C10): after each good copy, the folder's list against
// backup_run and the retention, in the invented Drive of C7 (pruebas: 3 dailies and 1 weekly kept).
import { afterEach, describe, expect, it, vi } from "vitest";
import { addSupplier, copyBench, type CopyBench } from "./copyFixtures";
import { runCopy } from "./runCopy";
import { trimCopies } from "./trimCopies";

vi.mock("./trimCopies", { spy: true });

afterEach(() => {
  vi.restoreAllMocks();
});

// The closing copy of a day of December 2026 (20:15 in Argentina), after a change of the business data.
const closing = async (bench: CopyBench, day: number) => {
  await addSupplier(bench, `proveedor-${day}`);
  bench.setNow(`2026-12-${String(day).padStart(2, "0")}T23:15:00.000Z`);
  return runCopy(bench.context, "closing");
};

const copyRuns = (bench: CopyBench) =>
  bench.db
    .selectFrom("backup_run")
    .select(["copy_kind", "started_at", "trashed_at", "missing_at", "drive_file_id", "file_name"])
    .where("operation", "=", "copy")
    .orderBy("started_at")
    .execute();

const alerts = (bench: CopyBench) =>
  bench.db
    .selectFrom("backup_run")
    .select(["reason", "reason_params"])
    .where("operation", "=", "alert")
    .execute();

const shown = (bench: CopyBench) => bench.copies().map(({ name }) => name.slice(19).replace(/Z-/, " "));

// Monday 21 to Friday 25 of December 2026.
const week = async (bench: CopyBench): Promise<void> => {
  for (const day of [21, 22, 23, 24, 25]) await closing(bench, day);
};

describe("after a good copy", () => {
  it("RF-CF-10: what the retention does not keep goes to Drive's trash, .db.gz and .json, never deleted", async () => {
    const bench = await copyBench();
    await week(bench);
    expect(shown(bench).filter((name) => name.endsWith(".db.gz"))).toEqual([
      "2026-12-21T2315 semanal.db.gz",
      "2026-12-23T2315 diaria.db.gz",
      "2026-12-24T2315 diaria.db.gz",
      "2026-12-25T2315 diaria.db.gz",
    ]);
    const trashed = [...bench.drive.files.values()].filter(({ trashed }) => trashed).map(({ name }) => name);
    expect(trashed).toEqual([
      "ferrebress-pruebas-2026-12-22T2315Z-diaria.db.gz",
      "ferrebress-pruebas-2026-12-22T2315Z-diaria.json",
    ]);
    expect(bench.drive.calls.some((call) => call.startsWith("DELETE"))).toBe(false);
    const runs = await copyRuns(bench);
    expect(runs.map(({ trashed_at }) => trashed_at)).toEqual([
      null,
      "2026-12-25T23:15:00.000Z",
      null,
      null,
      null,
    ]);
  });

  it("RF-CF-10: a failed copy takes nothing out", async () => {
    const bench = await copyBench();
    await week(bench);
    await addSupplier(bench, "proveedor-26");
    bench.drive.full = true;
    bench.setNow("2026-12-26T23:15:00.000Z");
    expect(await runCopy(bench.context, "closing")).toBe("failed");
    expect(shown(bench)).toHaveLength(8);
  });

  it("ADR-0048 §11.6: nothing that is not its own, of its app and environment, is seen or taken out", async () => {
    const bench = await copyBench();
    const own = { mimeType: "application/gzip", appProperties: {}, bytes: Buffer.from("x"), trashed: false };
    const name = "ferrebress-pruebas-2026-12-01T2315Z-diaria.db.gz";
    bench.drive.files.set("resguardo-1", { ...own, id: "resguardo-1", name, parents: ["resguardo"] });
    const other = "otra-app-pruebas-2026-12-01T2315Z-diaria.db.gz";
    bench.drive.files.set("ajeno-1", { ...own, id: "ajeno-1", name: other, parents: [bench.folderId] });
    await week(bench);
    expect(bench.drive.files.get("resguardo-1")?.trashed).toBe(false);
    expect(bench.drive.files.get("ajeno-1")?.trashed).toBe(false);
    expect((await copyRuns(bench)).map(({ file_name }) => file_name?.slice(19, 29))).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
    ]);
  });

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
        reason_params: JSON.stringify({ name: "ferrebress-pruebas-2026-12-21T2315Z-semanal.db.gz" }),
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

  it("ADR-0048 §9: if Drive fails after the copy, the copy stays good, nothing is taken out and an alert stays", async () => {
    const bench = await copyBench();
    for (const day of [21, 22, 23, 24]) await closing(bench, day);
    const oldest = (await copyRuns(bench))[1];
    bench.drive.fail(403, { on: `${String(oldest?.drive_file_id)}?fields=id` });
    expect(await closing(bench, 25)).toBe("done");
    expect(await alerts(bench)).toEqual([{ reason: "driveRefused", reason_params: "{}" }]);
    expect((await copyRuns(bench))[1]?.trashed_at).toBeNull();
    await closing(bench, 26);
    expect((await copyRuns(bench))[1]?.trashed_at).toBe("2026-12-26T23:15:00.000Z");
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

  it("RF-CF-10: a copy whose .json is no longer in Drive still goes to the trash", async () => {
    const bench = await copyBench();
    for (const day of [21, 22, 23, 24]) await closing(bench, day);
    const json = bench.copies().find(({ name }) => name.endsWith("22T2315Z-diaria.json"));
    bench.drive.files.delete(String(json?.id));
    expect(await closing(bench, 25)).toBe("done");
    expect((await copyRuns(bench))[1]?.trashed_at).toBe("2026-12-25T23:15:00.000Z");
  });

  it("ADR-0048 §9: an error that is not Drive's is not taken for one: the copy ends failed", async () => {
    const bench = await copyBench();
    vi.mocked(trimCopies).mockRejectedValueOnce(new TypeError("bug"));
    vi.spyOn(console, "error").mockReturnValue();
    expect(await closing(bench, 21)).toBe("failed");
  });
});

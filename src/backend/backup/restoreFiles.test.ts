// RF-CF-32, RF-CF-14, RF-CF-18, ADR-0048 §17: the files that went with a copy come back with a restore, each as it was; the restore test
// sees that they are there; and their sizes, for the estimate.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deleteSecret, secretsDirOf } from "@backend/app/secretFiles";
import { fileKindsOf } from "./checkCopy";
import { copyWithFiles, filesWorld, product } from "./copyFilesFixtures";
import { addSupplier, type CopyBench } from "./copyFixtures";
import type { FakeDrive } from "./drive/driveFixtures";
import { before, readyFile, restoreWith } from "./restoreFixtures";
import { runRestoreTest } from "./restoreTest";
import { testRuns } from "./restoreTestFixtures";
import { spaceFacts } from "./spaceFacts";

// What a Drive has of the photo, changed.
const spoil = (drive: FakeDrive, change: object): void => {
  const photos = [...drive.files.values()].filter(({ bytes }) => String(bytes) === "foto uno");
  for (const file of photos) Object.assign(file, change);
};
const photoPath = async (bench: CopyBench): Promise<string> => {
  const { photo_hash } = await bench.db
    .selectFrom("product")
    .select("photo_hash")
    .where("id", "=", product)
    .executeTakeFirstOrThrow();
  return join(bench.context.filesDir, `${photo_hash}.webp`);
};

afterEach(() => void vi.restoreAllMocks());

describe("restoring the files that went with a copy", () => {
  beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => undefined));
  const made = async () => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    const name = String(bench.copies().find((file) => file.name.endsWith(".gz"))?.name);
    const path = await photoPath(bench);
    rmSync(path);
    const restore = () => restoreWith(bench, ["preparar", name, readyFile(bench), before]);
    return { bench, name, path, restore };
  };

  it("RF-CF-14: the ones the server lacks are brought, each as it was, from any Drive that has it well", async () => {
    const { bench, path, restore } = await made();
    spoil(bench.drive, { bytes: Buffer.from("otra") });
    const { lines, status } = await restore();
    expect(status).toBe(0);
    expect(readFileSync(path, "utf8")).toBe("foto uno");
    expect(lines).toContain("Archivos que faltaban en el servidor y se trajeron de Google Drive: 1.");
  });

  it("RF-CF-14: one changed without Drive saying its sum is not taken either", async () => {
    const { bench, path, restore } = await made();
    bench.drive.reportsSha256 = false;
    spoil(bench.drive, { bytes: Buffer.from("otra") });
    await restore();
    expect(readFileSync(path, "utf8")).toBe("foto uno");
  });

  it("RF-CF-14: one that is nowhere does not stop the restore: it says how many", async () => {
    const { bench, restore } = await made();
    for (const drive of [bench.drive, bench.second]) spoil(drive, { trashed: true });
    const { lines, status } = await restore();
    expect(status).toBe(0);
    expect(lines).toContain("No están en Google Drive 1 archivos: lo que los nombra queda sin ellos.");
  });

  it("RF-CF-14: with a Drive that stops halfway, the other brings them; with none, the database is restored all the same", async () => {
    const { bench, path, restore } = await made();
    const filesFolder = async () =>
      (await bench.db.selectFrom("backup_drive").select("files_folder_id").executeTakeFirstOrThrow())
        .files_folder_id;
    bench.drive.fail("network", { times: 100, on: String(await filesFolder()) });
    expect((await restore()).status).toBe(0);
    expect(readFileSync(path, "utf8")).toBe("foto uno");
    rmSync(path);
    const photoId = (drive: FakeDrive): string =>
      String([...drive.files.values()].find(({ bytes }) => String(bytes) === "foto uno")?.id);
    bench.second.fail("network", { times: 100, on: `${photoId(bench.second)}?alt` });
    const { lines, status } = await restore();
    expect(status).toBe(0);
    expect(lines).toContain("No están en Google Drive 1 archivos: lo que los nombra queda sin ellos.");
  });

  it("RF-CF-14: with all of them on the server it brings none; with their folder gone from every Drive, it goes on", async () => {
    const { bench, path, restore } = await made();
    writeFileSync(path, "foto uno");
    expect((await restore()).lines).toContain(
      "Archivos que faltaban en el servidor y se trajeron de Google Drive: 0.",
    );
    rmSync(path);
    for (const drive of [bench.drive, bench.second])
      for (const file of drive.files.values()) file.trashed ||= file.name.endsWith("-archivos");
    await bench.db.updateTable("backup_drive").set({ files_folder_id: null }).execute();
    await bench.db.updateTable("backup_drive_more").set({ files_folder_id: null }).execute();
    const { lines, status } = await restore();
    expect(status).toBe(0);
    expect(lines).toContain("No están en Google Drive 1 archivos: lo que los nombra queda sin ellos.");
  });

  it("RF-CF-14: a copy brought by hand, without any Drive connected, is restored without them", async () => {
    const { bench } = await made();
    for (const { name, bytes } of bench.copies()) writeFileSync(join(bench.dataDir, name), bytes);
    for (const name of ["drive-token", "drive-token-2"] as const)
      await deleteSecret(secretsDirOf(bench.context.filesDir), name);
    const path = join(bench.dataDir, String(bench.copies().find(({ name }) => name.endsWith(".gz"))?.name));
    const { status, lines } = await restoreWith(bench, ["preparar-archivo", path, readyFile(bench), before]);
    expect(status).toBe(0);
    expect(lines).toContain("No están en Google Drive 1 archivos: lo que los nombra queda sin ellos.");
    expect(fileKindsOf(Buffer.from("no es un .json"))).toEqual([]);
  });

  it("RF-CF-14: without room on the server's disk they are not brought, and it says so; nothing is left half written", async () => {
    const { bench, name, path } = await made();
    const tight = async () => ({ freeBytes: 10e9 + 3, totalBytes: 100e9 });
    const args = ["preparar", name, readyFile(bench), before];
    const { lines, status } = await restoreWith(bench, args, { disk: tight });
    expect([status, existsSync(path)]).toEqual([0, false]);
    expect(lines).toContain(
      "No hay lugar en el servidor para traer todos los archivos de la copia: liberá espacio y volvé a restaurarla.",
    );
    // Something takes its name meanwhile: it can be written but not put there.
    const taken = async () => {
      mkdirSync(join(path, "x"), { recursive: true });
      return { freeBytes: 50e9, totalBytes: 100e9 };
    };
    expect((await restoreWith(bench, args, { disk: taken })).status).toBe(0);
    expect(readdirSync(bench.context.filesDir).filter((file) => file.split(".").length > 2)).toEqual([]);
  });

  it("RF-CF-18: the restore test says how many are missing in the Drive, once they had all been sent", async () => {
    const { bench } = await made();
    expect(await runRestoreTest(bench.context)).toBe("done");
    for (const drive of [bench.drive, bench.second]) spoil(drive, { trashed: true });
    expect(await runRestoreTest(bench.context)).toBe("failed");
    const reasons = (await testRuns(bench)).map(({ reason, reason_params }) => [
      reason,
      String(reason_params),
    ]);
    expect(reasons).toContainEqual(["testFilesMissing", expect.stringContaining('"count":1')]);
    await bench.db.updateTable("backup_drive_space").set({ files_pending: 1 }).execute();
    expect(await runRestoreTest(bench.context)).toBe("done");
  });
});

it("RF-CF-32: the estimate comes from what there is: the last copy, how they grew and each kind of file", async () => {
  const bench = await filesWorld();
  const facts = (now: string) =>
    spaceFacts(bench.db, { filesDir: bench.context.filesDir, now: new Date(now) });
  expect(await facts("2026-12-16T15:00:00.000Z")).toMatchObject({
    ...{ copyBytes: null, monthlyGrowthBytes: null },
    files: {
      photos: { count: 1, bytes: 8 },
      sheets: { count: 1, bytes: 3 },
      captures: { count: 0, bytes: 0 },
    },
  });
  await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
  expect(await facts("2026-12-16T15:00:00.000Z")).toMatchObject({ monthlyGrowthBytes: null });
  await bench.db.updateTable("backup_run").set({ size_bytes: 1000 }).execute();
  await addSupplier(bench, "a");
  await copyWithFiles(bench, "2027-01-15T15:00:00.000Z");
  const later = await facts("2027-01-15T15:00:00.000Z");
  expect(later.monthlyGrowthBytes).toBe(Number(later.copyBytes) - 1000);
});

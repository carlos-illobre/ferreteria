// RF-CF-34, ADR-0048 §18: an incremental copy changed, or with its .json changed, is never put together as if it were good; and one that does not
// rebuild when it is made never goes.
import { writeFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addSupplier, copyBench, type CopyBench } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { chooseIncremental } from "./incrementalFixtures";
import * as pageDelta from "./pageDelta";
import { before, readyFile, restoreWith } from "./restoreFixtures";
import { runCopy } from "./runCopy";

vi.mock("./pageDelta", async (original) => ({ ...(await original<typeof pageDelta>()) }));
afterEach(() => void vi.restoreAllMocks());

const at = async (bench: CopyBench, hour: string): Promise<void> => {
  bench.setNow(`2026-12-16T${hour}:00:00.000Z`);
  await addSupplier(bench, hour);
  await runCopy(bench.context, "frequent");
};
const named = (bench: CopyBench, end: string): FakeDriveFile =>
  bench.copies().find(({ name }) => name.endsWith(end)) as FakeDriveFile;
const isIncrementalMade = (bench: CopyBench): boolean =>
  bench.copies().some(({ name }) => name.endsWith(".inc.gz"));

const world = async (): Promise<CopyBench> => {
  const bench = await copyBench();
  await chooseIncremental(bench);
  await at(bench, "13");
  await at(bench, "15");
  return bench;
};
const restoring = async (bench: CopyBench): Promise<string> => {
  const name = "ferrebress-pruebas-2026-12-16T1500Z-frecuente.db.gz";
  return (await restoreWith(bench, ["preparar", name, readyFile(bench), before])).lines.join();
};
const changeManifest = (bench: CopyBench, change: (manifest: Record<string, unknown>) => object): void => {
  const file = named(bench, "1500Z-frecuente.json");
  const manifest = JSON.parse(String(file.bytes)) as Record<string, unknown>;
  file.bytes = Buffer.from(JSON.stringify({ ...manifest, ...change(manifest) }));
};

describe("restoring an incremental copy", () => {
  it("RF-CF-14: it is refused when it was changed in Drive, or its .json does not read or says another database", async () => {
    const bench = await world();
    const copy = named(bench, ".inc.gz");
    const { bytes } = copy;
    copy.bytes = Buffer.from("rota");
    expect(await restoring(bench)).toContain("no es igual a la que se copió");
    copy.bytes = bytes;
    changeManifest(bench, () => ({ rawSha256: "a".repeat(64) }));
    expect(await restoring(bench)).toContain("está dañada");
    changeManifest(bench, () => ({ base: "x" }));
    expect(await restoring(bench)).toContain("está dañada");
    named(bench, "1500Z-frecuente.json").bytes = Buffer.from("{");
    expect(await restoring(bench)).toContain("está dañada");
  });

  it("RF-CF-14: and when it cannot be put together, or its full one was changed without Drive saying its sum", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const bench = await world();
    vi.spyOn(pageDelta, "rebuildDelta").mockRejectedValueOnce(new Error("no da"));
    expect(await restoring(bench)).toContain("está dañada");
    bench.drive.reportsSha256 = false;
    named(bench, ".db.gz").bytes = Buffer.from("rota");
    expect(await restoring(bench)).toContain("su copia completa no está en Google Drive, o cambió");
  });
});

describe("making one", () => {
  it.each([
    ["fails", () => Promise.reject(new Error("no da"))],
    ["gives another database", async ({ file }: { file: string }) => writeFileSync(file, "otra")],
  ])("RF-CF-34: one whose rebuilding %s does not go: a full one does", async (_, rebuild) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const bench = await copyBench();
    await chooseIncremental(bench);
    await at(bench, "13");
    vi.spyOn(pageDelta, "rebuildDelta").mockImplementationOnce(rebuild);
    await at(bench, "15");
    expect(isIncrementalMade(bench)).toBe(false);
    await at(bench, "16");
    expect(isIncrementalMade(bench)).toBe(true);
  });

  it("RF-CF-13: the jump of size is of the database in each; of one made by a version of before nothing is known", async () => {
    const bench = await world();
    const jumps = async (): Promise<number> =>
      (await bench.db.selectFrom("anomaly").select("id").where("type", "=", "backupSizeJump").execute())
        .length;
    expect(await jumps()).toBe(0);
    await bench.db.updateTable("backup_run").set({ raw_bytes: null }).execute();
    await at(bench, "17");
    expect(await jumps()).toBe(0);
    await bench.db.updateTable("backup_run").set({ raw_bytes: 1000 }).execute();
    await at(bench, "18");
    expect(await jumps()).toBe(1);
  });

  it("RF-CF-34: without Drive saying its sum the full one is taken as it was sent; not even known, it is as gone", async () => {
    const bench = await copyBench();
    bench.drive.reportsSha256 = false;
    await chooseIncremental(bench);
    await at(bench, "13");
    await at(bench, "15");
    expect(isIncrementalMade(bench)).toBe(true);
    await bench.db.deleteFrom("backup_run").where("base_name", "is", null).execute();
    bench.setNow("2026-12-16T16:00:00.000Z");
    expect(await runCopy(bench.context, "frequent")).toBe("done");
  });
});

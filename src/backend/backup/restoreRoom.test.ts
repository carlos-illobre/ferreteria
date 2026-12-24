// RF-CF-24, ADR-0057 §3 «Disco»: before restoring or drilling a copy, preproduction checks that the disk keeps the
// copies' free space (ADR-0048 §8: its setting, never under its security minimum) with the copy decompressed; without
// it, it says how much is missing and touches nothing. Production and tests ask only the free space.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { leftovers, type CopyBench } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { before, filesOf, readyFile, restoreWith } from "./restoreFixtures";
import { benchWithCopies, fileNamed } from "./restoreTestFixtures";

const name = "ferrebress-produccion-2026-12-20T0600Z-manual.db.gz";

// The bench's copy as production's, brought by hand to preproduction; and the size its .json says.
const preproduction = async (): Promise<{ bench: CopyBench; file: string; rawBytes: number }> => {
  const bench = await benchWithCopies();
  bench.context = { ...bench.context, env: { ...bench.context.env, BACKUP_ENVIRONMENT: "preproduccion" } };
  const folder = mkdtempSync(join(tmpdir(), "ferrebress-brought-"));
  const [gz] = fileNamed(bench, ".db.gz") as [FakeDriveFile];
  const [json] = fileNamed(bench, ".json") as [FakeDriveFile];
  const manifest = { ...(JSON.parse(String(json.bytes)) as { rawBytes: number }), environment: "produccion" };
  writeFileSync(join(folder, name), gz.bytes);
  writeFileSync(join(folder, name.replace(".db.gz", ".json")), JSON.stringify(manifest));
  return { bench, file: join(folder, name), rawBytes: manifest.rawBytes };
};

// 100 GB, with the 10 % of the setting free plus `extra` bytes.
const diskWith = (extra: number) => async () => ({ freeBytes: 10e9 + extra, totalBytes: 100e9 });

const orders = (bench: CopyBench, file: string): string[][] => [
  ["preparar-archivo", file, readyFile(bench), before],
  ["probar-archivo", file],
];

const noRoom =
  "No hay lugar en el servidor para la copia: descomprimida, le dejaría al disco menos del 10 % libre. Faltan 1 MB: liberá espacio y volvé a intentar. No se tocó nada.";

describe("the room of a restore in preproduction", () => {
  it("RF-CF-24: a byte short of the copy decompressed, it says how much is missing and touches nothing", async () => {
    const { bench, file, rawBytes } = await preproduction();
    for (const args of orders(bench, file)) {
      expect(await restoreWith(bench, args, { disk: diskWith(rawBytes - 1) })).toEqual({
        status: 1,
        lines: [noRoom],
      });
      expect(filesOf(readyFile(bench))).toEqual([]);
      expect(leftovers(bench).filter((left) => left !== ".restore")).toEqual([]);
    }
  });

  it("RF-CF-24: with room for the copy decompressed, it restores and drills", async () => {
    const { bench, file, rawBytes } = await preproduction();
    for (const args of orders(bench, file))
      expect((await restoreWith(bench, args, { disk: diskWith(rawBytes) })).status).toBe(0);
  });

  it("ADR-0048 §8: the setting of its database counts, never under its security minimum", async () => {
    const { bench, file, rawBytes } = await preproduction();
    await bench.db
      .insertInto("param")
      .values({ id: "backupFreeSpacePercent", value_e4: 10_000, updated_at: "2026-12-01T00:00:00.000Z" })
      .execute();
    const disk = async () => ({ freeBytes: 5e9 + rawBytes - 1, totalBytes: 100e9 });
    expect((await restoreWith(bench, ["probar-archivo", file], { disk })).lines).toEqual([
      noRoom.replace("10 %", "5 %"),
    ]);
  });

  it("ADR-0048 §8: production and tests ask only the free space", async () => {
    const bench = await benchWithCopies();
    const args = ["probar", "ferrebress-pruebas-2026-12-20T0600Z-manual.db.gz"];
    expect((await restoreWith(bench, args, { disk: diskWith(-10e9) })).status).toBe(0);
  });
});

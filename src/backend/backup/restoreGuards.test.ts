// RF-CF-14, ADR-0048 §2, §8 and §12 (S2, the backups' security audit): `preparar`, `preparar-archivo` and `probar`
// refuse a copy whose .json says another app or environment though its name is this server's, a copy that is not
// the one backup_run knows, a copy past its size, and any of them without the copies' free space; and leave nothing.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { leftovers, type CopyBench } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { before, downloads, filesOf, readyFile, restoreWith } from "./restoreFixtures";
import { benchWithCopies, editManifest, fileNamed, swapInDrive } from "./restoreTestFixtures";

const dailyName = "ferrebress-pruebas-2026-12-20T0600Z-manual.db.gz";

// The copy's two files, as the owner brings them by hand.
const broughtByHand = (bench: CopyBench): string => {
  const folder = mkdtempSync(join(tmpdir(), "ferrebress-brought-"));
  const [gz] = fileNamed(bench, ".db.gz") as [FakeDriveFile];
  const [manifest] = fileNamed(bench, ".json") as [FakeDriveFile];
  writeFileSync(join(folder, dailyName), gz.bytes);
  writeFileSync(join(folder, dailyName.replace(".db.gz", ".json")), manifest.bytes);
  return join(folder, dailyName);
};

const orders = {
  preparar: (bench: CopyBench) => ["preparar", dailyName, readyFile(bench), before],
  "preparar-archivo": (bench: CopyBench) => [
    "preparar-archivo",
    broughtByHand(bench),
    readyFile(bench),
    before,
  ],
  probar: () => ["probar", dailyName],
};

const sources = Object.entries(orders);

// Refused with this line, without the restored database nor anything decompressed (.restore/ is the script's, which
// removes it).
const refused = async (bench: CopyBench, args: string[], line: string): Promise<void> => {
  expect(await restoreWith(bench, args)).toEqual({ status: 1, lines: [line] });
  expect(filesOf(readyFile(bench))).toEqual([]);
  expect(leftovers(bench).filter((name) => name !== ".restore")).toEqual([]);
};

const spoilManifest = (bench: CopyBench, edit: (manifest: Record<string, unknown>) => void): void =>
  editManifest(fileNamed(bench, ".json")[0] as FakeDriveFile, edit);

describe("the restore command's guards", () => {
  it.each(sources)(
    "ADR-0048 §2 and §12 (S2 report 1 SRV-1, report 2 SRV-3): `%s` of a copy whose .json says another environment or app is refused",
    async (_, args) => {
      for (const [field, value] of [
        ["environment", "produccion"],
        ["app", "otra-app"],
      ] as const) {
        const bench = await benchWithCopies();
        spoilManifest(bench, (manifest) => (manifest[field] = value));
        await refused(
          bench,
          args(bench),
          `La copia ${dailyName} no es de ferrebress en pruebas (lo dice su .json): no se usa. No se tocó nada.`,
        );
      }
    },
  );

  it.each(sources)(
    "ADR-0048 §12 (S2 report 2 SRV-1): `%s` of a copy that is not the one backup_run knows is refused",
    async (_, args) => {
      const bench = await benchWithCopies();
      swapInDrive(bench);
      await refused(
        bench,
        args(bench),
        `La copia ${dailyName} no es igual a la que se copió (su suma de control no coincide). No se tocó nada.`,
      );
    },
  );

  it("ADR-0048 §12 (S2 report 2 SRV-1): on a server with no record of the copy, its .json is what checks it", async () => {
    const bench = await benchWithCopies();
    swapInDrive(bench);
    await bench.db.deleteFrom("backup_run").execute();
    expect((await restoreWith(bench, orders.preparar(bench))).status).toBe(0);
  });

  it.each(sources)(
    "ADR-0048 §12, securityLimits.restoreDatabaseBytes (S2 report 2 SRV-2): `%s` of a copy past the host's cap is refused",
    async (_, args) => {
      const bench = await benchWithCopies();
      bench.context = { ...bench.context, restoreBytes: 4096 };
      await refused(
        bench,
        args(bench),
        `La copia ${dailyName} está dañada o le falta su descripción (.json). No se tocó nada.`,
      );
    },
  );

  it.each(sources)(
    "ADR-0048 §8 and §12 (S2 report 2 SRV-2): `%s` without the copies' free space downloads and decompresses nothing",
    async (_, args) => {
      const bench = await benchWithCopies();
      bench.context = { ...bench.context, freeSpace: async () => 9.5 };
      const downloaded = downloads(bench).length;
      await refused(
        bench,
        args(bench),
        "No hay lugar en el servidor para comprobar la copia: hace falta al menos un 10 % del disco libre. Liberá espacio y volvé a intentar. No se tocó nada.",
      );
      expect(downloads(bench)).toHaveLength(downloaded);
    },
  );
});

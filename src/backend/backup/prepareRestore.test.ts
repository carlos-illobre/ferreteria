// RF-CF-14, RF-CF-20, ADR-0048 §11.9 and §12 (plan C14): `preparar` and `preparar-archivo` leave the copy, checked and
// up to date, where the script asks, beside the live database and never on it, with its restore row not told yet;
// another app or environment, a copy newer than the app and a copy that fails its checks touch nothing.
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { migrationFiles } from "@backend/db/migrationFiles";
import type { CopyBench } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { before, downloads, filesOf, openReady, readyFile, restoreWith } from "./restoreFixtures";
import { benchWithCopies, editManifest, fileNamed } from "./restoreTestFixtures";
import { tempFolder } from "@backend/app/tempFolder";

const dailyName = "ferrebress-pruebas-2026-12-20T0600Z-manual.db.gz";

const prepare = (bench: CopyBench, name: string, migrations = migrationFiles) =>
  restoreWith(bench, ["preparar", name, readyFile(bench), before], { migrations });

// The copy's two files, as the owner brings them by hand.
const broughtByHand = (bench: CopyBench, { withManifest = true } = {}): string => {
  const folder = tempFolder();
  const [gz] = fileNamed(bench, ".db.gz") as [FakeDriveFile];
  const [manifest] = fileNamed(bench, ".json") as [FakeDriveFile];
  writeFileSync(join(folder, dailyName), gz.bytes);
  if (withManifest) writeFileSync(join(folder, dailyName.replace(".db.gz", ".json")), manifest.bytes);
  return join(folder, dailyName);
};

const restoreRows = async (bench: CopyBench) => {
  const ready = openReady(bench);
  const rows = await ready
    .selectFrom("backup_run")
    .select([
      "operation",
      "status",
      "busy",
      "file_name",
      "drive_file_id",
      "reason",
      "reason_params",
      "is_notified",
    ])
    .execute();
  const suppliers = await ready.selectFrom("supplier").select("id").execute();
  await ready.destroy();
  return { rows, suppliers: suppliers.length };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("prepareRestore", () => {
  it("RF-CF-14, RF-CF-20: a copy of Drive is left ready beside the live database, with its row not told yet", async () => {
    const bench = await benchWithCopies();
    const [gz] = fileNamed(bench, ".db.gz");
    expect(await prepare(bench, dailyName)).toEqual({
      status: 0,
      lines: [`La copia ${dailyName} está comprobada y lista para restaurar.`],
    });
    expect(filesOf(readyFile(bench))).toEqual([readyFile(bench)]);
    expect(await restoreRows(bench)).toEqual({
      rows: [
        {
          operation: "restore",
          status: "done",
          busy: null,
          file_name: dailyName,
          drive_file_id: gz?.id,
          reason: null,
          reason_params: JSON.stringify({ before, changes: 0 }),
          is_notified: 0,
        },
      ],
      suppliers: (await bench.db.selectFrom("supplier").select("id").execute()).length,
    });
    expect(
      await bench.db.selectFrom("backup_run").select("id").where("operation", "=", "restore").execute(),
    ).toEqual([]);
  });

  it("RF-CF-14: a copy of another app or another environment is refused before downloading anything", async () => {
    const bench = await benchWithCopies();
    const downloaded = downloads(bench).length;
    for (const name of [
      "tienda-pruebas-2026-12-20T0600Z-manual.db.gz",
      "ferrebress-produccion-2026-12-20T0600Z-manual.db.gz",
    ]) {
      expect(await prepare(bench, name)).toEqual({
        status: 1,
        lines: [`La copia ${name} no es de ferrebress en pruebas: no se usa.`],
      });
    }
    expect(downloads(bench)).toHaveLength(downloaded);
    expect(filesOf(readyFile(bench))).toEqual([]);
  });

  it("RF-CF-14: a copy newer than the app installed is refused, and nothing is left", async () => {
    const bench = await benchWithCopies();
    const [manifest] = fileNamed(bench, ".json");
    const { migration } = JSON.parse(String(manifest?.bytes)) as { migration: string };
    const older = Object.fromEntries(Object.entries(migrationFiles).filter(([name]) => name !== migration));
    expect(await prepare(bench, dailyName, older)).toEqual({
      status: 1,
      lines: [
        `La copia ${dailyName} es de una versión más nueva que la instalada (tiene la migración ${migration}): primero desplegá una versión que la conozca. No se tocó nada.`,
      ],
    });
    expect(filesOf(readyFile(bench))).toEqual([]);
  });

  it("RF-CF-14: a copy that fails its checks is refused, and what was half made goes", async () => {
    const bench = await benchWithCopies();
    const [manifest] = fileNamed(bench, ".json");
    if (manifest)
      editManifest(
        manifest,
        (content) => (content["rows"] = { ...(content["rows"] as object), supplier: 999 }),
      );
    expect((await prepare(bench, dailyName)).lines).toEqual([
      `La copia ${dailyName} no tiene las filas que tenía al copiarla. No se tocó nada.`,
    ]);
    expect(filesOf(readyFile(bench))).toEqual([]);
  });

  it("RF-CF-14: a copy brought by hand, with its .json beside it, is checked the same", async () => {
    const bench = await benchWithCopies();
    const downloaded = downloads(bench).length;
    const args = ["preparar-archivo", broughtByHand(bench), readyFile(bench), before];
    expect((await restoreWith(bench, args)).status).toBe(0);
    expect((await restoreRows(bench)).rows).toMatchObject([{ file_name: dailyName, drive_file_id: null }]);
    expect(downloads(bench)).toHaveLength(downloaded);
  });

  it("RF-CF-14: a copy brought by hand without its .json, or that is not there, is refused", async () => {
    const bench = await benchWithCopies();
    const alone = broughtByHand(bench, { withManifest: false });
    expect((await restoreWith(bench, ["preparar-archivo", alone, readyFile(bench), before])).lines).toEqual([
      `Falta ${dailyName.replace(".db.gz", ".json")} al lado de ${dailyName}: copiá los dos archivos de la copia.`,
    ]);
    const missing = join(tmpdir(), "ninguna", dailyName);
    expect((await restoreWith(bench, ["preparar-archivo", missing, readyFile(bench), before])).lines).toEqual(
      [`No encuentro el archivo ${dailyName}.`],
    );
  });

  it("RF-CF-14: anything else that stops it is logged and said, and nothing is touched", async () => {
    const bench = await benchWithCopies();
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const blocked = join(bench.dataDir, "un-archivo");
    writeFileSync(blocked, "");
    const said = await restoreWith(bench, ["preparar", dailyName, join(blocked, "ready.db"), before]);
    expect(said).toEqual({
      status: 1,
      lines: ["No se pudo terminar: el detalle quedó en el registro de arriba. No se tocó nada."],
    });
    expect(error).toHaveBeenCalledOnce();
  });
});

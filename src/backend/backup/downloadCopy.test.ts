// RF-CF-24, ADR-0057 §5 (`bajar`): an installation with copies downloads one of its own from Drive, checks it before
// leaving it (its .json and its SHA-256, against the .json and against backup_run) and leaves the .db.gz and its .json,
// with who may do what now, 600, in the folder of data/ the script gives; a copy that is not the one copied, of another environment or without
// room is refused, and nothing is left.
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { leftovers, type CopyBench } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { restoreWith } from "./restoreFixtures";
import { benchWithCopies, editManifest, fileNamed, swapInDrive } from "./restoreTestFixtures";

const name = "ferrebress-pruebas-2026-12-20T0600Z-manual.db.gz";
const manifestName = name.replace(".db.gz", ".json");

const outOf = (bench: CopyBench): string => join(bench.dataDir, ".restore", "out");

const download = (bench: CopyBench, copy = name) => restoreWith(bench, ["bajar", copy, outOf(bench)]);

const nothingLeft = (bench: CopyBench): void => {
  expect(existsSync(join(outOf(bench), name))).toBe(false);
  expect(leftovers(bench).filter((left) => left !== ".restore")).toEqual([]);
};

describe("bajar", () => {
  it("RF-CF-24: it leaves the copy as Drive has it and its .json, 600, and says it came down as it was copied", async () => {
    const bench = await benchWithCopies();
    expect(await download(bench)).toEqual({
      status: 0,
      lines: [`La copia ${name} bajó igual a la que se copió (su suma de control coincide).`],
    });
    const [gz] = fileNamed(bench, ".db.gz") as [FakeDriveFile];
    const [json] = fileNamed(bench, ".json") as [FakeDriveFile];
    expect(readFileSync(join(outOf(bench), name))).toEqual(gz.bytes);
    // Its .json is Drive's and, besides, who may do what now (S7 SRV-2).
    const { accessNow, ...asInDrive } = JSON.parse(
      String(readFileSync(join(outOf(bench), manifestName))),
    ) as Record<string, unknown>;
    expect(asInDrive).toEqual(JSON.parse(String(json.bytes)));
    expect(accessNow).toMatchObject({ at: "2026-12-21T04:00:00.000Z", removed: [] });
    for (const file of [name, manifestName])
      expect(statSync(join(outOf(bench), file)).mode & 0o777).toBe(0o600);
    expect(
      await bench.db.selectFrom("backup_run").select("id").where("operation", "=", "restore").execute(),
    ).toEqual([]);
  });

  it("RF-CF-24: a copy that is not the one backup_run knows is refused", async () => {
    const bench = await benchWithCopies();
    swapInDrive(bench);
    expect((await download(bench)).lines).toEqual([
      `La copia ${name} no es igual a la que se copió (su suma de control no coincide). No se tocó nada.`,
    ]);
    nothingLeft(bench);
  });

  it("RF-CF-11: a copy whose .json says another environment, or that is not JSON, is refused", async () => {
    for (const [edit, line] of [
      [
        (manifest: Record<string, unknown>) => (manifest["environment"] = "produccion"),
        `La copia ${name} no es de ferrebress en pruebas (lo dice su .json): no se usa. No se tocó nada.`,
      ],
      [
        (manifest: Record<string, unknown>) => delete manifest["sha256"],
        `La copia ${name} está dañada o le falta su descripción (.json). No se tocó nada.`,
      ],
    ] as const) {
      const bench = await benchWithCopies();
      editManifest(fileNamed(bench, ".json")[0] as FakeDriveFile, edit);
      expect((await download(bench)).lines).toEqual([line]);
      nothingLeft(bench);
    }
  });

  it("RF-CF-11: a copy of another environment by its name is not asked for", async () => {
    const bench = await benchWithCopies();
    const other = name.replace("pruebas", "produccion");
    expect((await download(bench, other)).lines).toEqual([
      `La copia ${other} no es de ferrebress en pruebas: no se usa.`,
    ]);
    nothingLeft(bench);
  });

  it("ADR-0048 §8: without the copies' free space nothing is downloaded", async () => {
    const bench = await benchWithCopies();
    bench.context = { ...bench.context, freeSpace: async () => 9.5 };
    expect((await download(bench)).status).toBe(1);
    nothingLeft(bench);
  });
});

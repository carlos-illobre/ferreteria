// RF-CF-14, ADR-0048 §12 (plan C14): the restore command's orders against the invented Drive (never Google): `lista`
// the copies of this app and environment, `probar` checks one apart and touches nothing, and an order it does not
// know, a server without the copies configured or Drive not connected say so and do nothing.
import { describe, expect, it } from "vitest";
import { copyBench, leftovers } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { restoreWith } from "./restoreFixtures";
import { benchWithCopies, fileNamed } from "./restoreTestFixtures";

const dailyName = "ferrebress-pruebas-2026-12-20T0600Z-manual.db.gz";
const olderName = "ferrebress-pruebas-2025-12-20T0600Z-manual.db.gz";

describe("restoreCommand", () => {
  it("RF-CF-14: `lista` shows this app's and environment's copies in Drive, newest first, with their size", async () => {
    const bench = await benchWithCopies({ older: true });
    const { status, lines } = await restoreWith(bench, ["lista"]);
    expect(status).toBe(0);
    expect(lines[0]).toBe("Copias de ferrebress en pruebas en Google Drive, de la más nueva a la más vieja:");
    expect(lines.slice(1).map((line) => line.replace(/ {2}\(\d+,\d MB\)$/, ""))).toEqual([
      dailyName,
      olderName,
    ]);
  });

  it("RF-CF-14: `lista` with no copy yet says so", async () => {
    expect((await restoreWith(await copyBench(), ["lista"])).lines[1]).toBe(
      "No hay copias en Google Drive todavía.",
    );
  });

  it("RF-CF-14: without Drive connected it says so, as the copies say it", async () => {
    const bench = await benchWithCopies();
    await bench.db.deleteFrom("backup_drive").execute();
    expect(await restoreWith(bench, ["lista"])).toEqual({
      status: 1,
      lines: ["Google Drive no está conectado."],
    });
  });

  it("RF-CF-14: a server without BACKUP_APP or BACKUP_ENVIRONMENT does nothing", async () => {
    const bench = await benchWithCopies();
    bench.context = { ...bench.context, env: { ...bench.context.env, BACKUP_ENVIRONMENT: "" } };
    const { status, lines } = await restoreWith(bench, ["lista"]);
    expect([status, lines[0]]).toEqual([
      1,
      "Las copias no están configuradas en este servidor: falta BACKUP_APP o BACKUP_ENVIRONMENT.",
    ]);
  });

  it("RF-CF-14: an order it does not know shows the orders", async () => {
    const bench = await benchWithCopies();
    const wrong = [
      [],
      ["borrar"],
      ["toString", "x"],
      ["lista", "x"],
      ["probar"],
      ["probar", dailyName, "x"],
      ["preparar"],
      ["preparar", dailyName, "x"],
      ["preparar", dailyName, "", "x"],
      ["preparar-archivo"],
      ["probar-archivo"],
      ["probar-archivo", "x.db.gz", "x"],
      ["bajar"],
      ["bajar", dailyName],
      ["bajar", dailyName, "", "x"],
      ["bajar", dailyName, "x", "y"],
    ];
    for (const args of wrong) {
      expect((await restoreWith(bench, args)).status).toBe(2);
    }
    expect((await restoreWith(bench, ["probar"])).lines[0]).toMatch(/^Uso: lista \| probar <copia>/);
  });

  it("RF-CF-14: `probar` checks the copy apart, says it serves and how long it took, and leaves nothing", async () => {
    const bench = await benchWithCopies();
    const { status, lines } = await restoreWith(bench, ["probar", dailyName]);
    expect(status).toBe(0);
    expect(lines).toEqual([
      `La copia ${dailyName} sirve: bajó igual, está sana, tiene las filas que tenía y se pone al día con la versión instalada. Tardó 0 segundos. La base en uso no se tocó.`,
    ]);
    expect(leftovers(bench)).toEqual([]);
    expect(
      await bench.db.selectFrom("backup_run").select("id").where("operation", "=", "restore").execute(),
    ).toEqual([]);
  });

  it("RF-CF-14: `probar` on a spoiled copy says what is wrong, and leaves nothing", async () => {
    const bench = await benchWithCopies();
    const [gz] = fileNamed(bench, ".db.gz");
    if (gz) gz.bytes = Buffer.from("otra cosa");
    expect(await restoreWith(bench, ["probar", dailyName])).toEqual({
      status: 1,
      lines: [
        `La copia ${dailyName} no es igual a la que se copió (su suma de control no coincide). No se tocó nada.`,
      ],
    });
    expect(leftovers(bench)).toEqual([]);
  });

  it("RF-CF-14: a copy whose .json is not JSON, or says no migration, is damaged", async () => {
    const bench = await benchWithCopies();
    const [manifest] = fileNamed(bench, ".json") as [FakeDriveFile];
    for (const bytes of ["no es JSON", "{}"]) {
      manifest.bytes = Buffer.from(bytes);
      expect((await restoreWith(bench, ["probar", dailyName])).lines).toEqual([
        `La copia ${dailyName} está dañada o le falta su descripción (.json). No se tocó nada.`,
      ]);
    }
  });

  it("RF-CF-14: a copy without its .json in Drive is not offered", async () => {
    const bench = await benchWithCopies();
    const [manifest] = fileNamed(bench, ".json") as [FakeDriveFile];
    manifest.trashed = true;
    expect((await restoreWith(bench, ["lista"])).lines[1]).toBe("No hay copias en Google Drive todavía.");
  });

  it("RF-CF-14: a copy that is not in Drive is not found", async () => {
    const bench = await benchWithCopies();
    const name = "ferrebress-pruebas-2026-12-19T0600Z-diaria.db.gz";
    expect((await restoreWith(bench, ["probar", name])).lines).toEqual([
      `No está en Google Drive la copia ${name}: elegila de las que muestra «lista».`,
    ]);
  });
});

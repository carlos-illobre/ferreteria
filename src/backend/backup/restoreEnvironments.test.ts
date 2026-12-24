// RF-CF-11, RF-CF-24, ADR-0057 §5: which copies each installation restores, by the name and by the .json, brought by
// hand (`probar-archivo` and `preparar-archivo`): production and tests only their own, preproduction only
// production's; a production copy in tests is refused always. And preproduction, without Drive, sends whatever needs it
// to `bajar` in production.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { leftovers, type CopyBench } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { before, downloads, filesOf, readyFile, restoreWith } from "./restoreFixtures";
import { benchWithCopies, fileNamed } from "./restoreTestFixtures";

const at = "2026-12-20T0600Z-manual";

// The bench's copy as if another app or environment made it: its name and its .json say so.
const broughtAs = (bench: CopyBench, { app, environment }: { app: string; environment: string }): string => {
  const folder = mkdtempSync(join(tmpdir(), "ferrebress-brought-"));
  const [gz] = fileNamed(bench, ".db.gz") as [FakeDriveFile];
  const [json] = fileNamed(bench, ".json") as [FakeDriveFile];
  const manifest = { ...(JSON.parse(String(json.bytes)) as object), app, environment };
  const name = `${app}-${environment}-${at}`;
  writeFileSync(join(folder, `${name}.db.gz`), gz.bytes);
  writeFileSync(join(folder, `${name}.json`), JSON.stringify(manifest));
  return join(folder, `${name}.db.gz`);
};

const installedAs = async (installation: string): Promise<CopyBench> => {
  const bench = await benchWithCopies();
  bench.context = { ...bench.context, env: { ...bench.context.env, BACKUP_ENVIRONMENT: installation } };
  return bench;
};

const copies = [
  { app: "ferrebress", environment: "produccion" },
  { app: "ferrebress", environment: "pruebas" },
  { app: "otra-app", environment: "produccion" },
];

const argsOf = {
  "probar-archivo": (_: CopyBench, file: string) => ["probar-archivo", file],
  "preparar-archivo": (bench: CopyBench, file: string) => [
    "preparar-archivo",
    file,
    readyFile(bench),
    before,
  ],
};

// Whose copies it restores.
const restoresOf = (installation: string): string => (installation === "pruebas" ? "pruebas" : "produccion");

// Each installation, each copy and each order: «taken», or why not; and the restored database it leaves.
const cases = ["produccion", "pruebas", "preproduccion"].flatMap((installation) =>
  copies.flatMap(({ app, environment }) => {
    const restores = restoresOf(installation);
    const takes = app === "ferrebress" && environment === restores;
    const said = takes
      ? "taken"
      : [`La copia ${app}-${environment}-${at}.db.gz no es de ferrebress en ${restores}: no se usa.`];
    return [
      { installation, app, environment, order: "probar-archivo" as const, said, ready: 0 },
      { installation, app, environment, order: "preparar-archivo" as const, said, ready: takes ? 1 : 0 },
    ];
  }),
);

describe("which copies each installation restores", () => {
  it.each(cases)(
    "RF-CF-11, RF-CF-24: $installation, `$order` of a copy of $app in $environment: $said",
    async ({ installation, app, environment, order, said, ready }) => {
      const bench = await installedAs(installation);
      const file = broughtAs(bench, { app, environment });
      const { status, lines } = await restoreWith(bench, argsOf[order](bench, file));
      expect(status === 0 ? "taken" : lines).toEqual(said);
      expect(filesOf(readyFile(bench))).toHaveLength(ready);
    },
  );

  it("RF-CF-24: preproduction refuses a copy named production's whose .json says tests", async () => {
    const bench = await installedAs("preproduccion");
    const file = broughtAs(bench, { app: "ferrebress", environment: "produccion" });
    const json = file.replace(".db.gz", ".json");
    const manifest = JSON.parse(String(readFileSync(json))) as object;
    writeFileSync(json, JSON.stringify({ ...manifest, environment: "pruebas" }));
    expect(await restoreWith(bench, ["preparar-archivo", file, readyFile(bench), before])).toEqual({
      status: 1,
      lines: [
        `La copia ferrebress-produccion-${at}.db.gz no es de ferrebress en produccion (lo dice su .json): no se usa. No se tocó nada.`,
      ],
    });
    expect(filesOf(readyFile(bench))).toEqual([]);
  });

  it.each([
    [["lista"]],
    [["probar", `ferrebress-produccion-${at}.db.gz`]],
    [["preparar", `ferrebress-produccion-${at}.db.gz`, "/data/.restore/ready.db", before]],
    [["bajar", `ferrebress-produccion-${at}.db.gz`, "/data/.restore/out"]],
  ])("ADR-0057 §5: in preproduction %j has no Drive: it says to bring it with `bajar`", async (args) => {
    const bench = await installedAs("preproduccion");
    const downloaded = downloads(bench).length;
    expect(await restoreWith(bench, args)).toEqual({
      status: 1,
      lines: [
        "Preproducción no tiene Google Drive: bajá la copia en producción con «backup-restore.sh bajar <copia> <carpeta>» y traela acá con «probar-archivo» o «desde-archivo».",
      ],
    });
    expect([downloads(bench).length, leftovers(bench)]).toEqual([downloaded, []]);
  });
});

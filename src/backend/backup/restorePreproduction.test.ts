// RF-CF-22, RF-CF-24, RF-US-25, ADR-0057 §5 (S7 SRV-2, DEP-2, SRV-4): the whole way of a copy from production to
// preproduction, two installations with a database each. Who was removed in production after the copy does not get in,
// and the roles are compared with production's as `bajar` found them, never with preproduction's own database.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { copyBench, thisMark, type CopyBench } from "./copyFixtures";
import { addPerson, changeAfterCopy, copyWithPeople, created_at, removedAt } from "./restoreAccessFixtures";
import { before, filesOf, openReady, readyFile, restoreWith } from "./restoreFixtures";

const copyName = "ferrebress-produccion-2026-12-21T0500Z-manual.db.gz";
const checked = `La copia ${copyName} está comprobada y lista para restaurar.`;
const until =
  "Es lo que había en producción el 21/12/2026 a las 04:00, cuando se bajó la copia: a quien saques allá después, sacalo también acá.";

const installedAs = async (installation: string): Promise<CopyBench> => {
  const bench = await copyBench({ ...thisMark("2026-12-16T15:00:00.000Z"), environment: "produccion" });
  bench.context = { ...bench.context, env: { ...bench.context.env, BACKUP_ENVIRONMENT: installation } };
  return bench;
};

const production = async (): Promise<CopyBench> => {
  const bench = await installedAs("produccion");
  await copyWithPeople(bench);
  return bench;
};

// `bajar` in production at 04:00 of 21/12/2026 in Argentina; where it leaves the copy.
const broughtFrom = async (bench: CopyBench): Promise<string> => {
  bench.setNow("2026-12-21T07:00:00.000Z");
  const folder = join(bench.dataDir, ".restore", "out");
  expect((await restoreWith(bench, ["bajar", copyName, folder])).status).toBe(0);
  return join(folder, copyName);
};

const prepare = (bench: CopyBench, file: string) =>
  restoreWith(bench, ["preparar-archivo", file, readyFile(bench), before]);

const accessOf = async (bench: CopyBench) => {
  const ready = openReady(bench);
  const people = await ready
    .selectFrom("authorized_user")
    .select(["id", "removed_at"])
    .where("id", "in", ["b", "c", "e"])
    .orderBy("id")
    .execute();
  const roles = await ready.selectFrom("user_role").selectAll().where("user_id", "in", ["b", "c"]).execute();
  const row = await ready.selectFrom("backup_run").select("reason_params").executeTakeFirstOrThrow();
  await ready.destroy();
  return { people, roles, changes: (JSON.parse(String(row.reason_params)) as { changes: number }).changes };
};

describe("a copy brought from production to preproduction", () => {
  it("RF-CF-22, RF-US-25 (S7 SRV-2, SRV-4): who was removed in production after it stays out, and the changes of roles are production's", async () => {
    const live = await production();
    await changeAfterCopy(live);
    const file = await broughtFrom(live);
    const pre = await installedAs("preproduccion");
    expect(await prepare(pre, file)).toEqual({
      status: 0,
      lines: [
        "Siguen sacadas las cuentas que se sacaron después de la copia: Usuario de prueba B.",
        "Estos cambios de roles y permisos son de después de la copia y quedan como estaban en ella; revisalos en Administración:",
        "- El rol «Copias» vuelve a tener el permiso «Copias de seguridad».",
        "- Usuario de prueba C deja de tener el rol «Copias».",
        "- El rol «Copias» deja de tener el permiso «permiso.viejo».",
        "- El rol «Copias» deja de tener el permiso «Claves de servicios».",
        until,
        checked,
      ],
    });
    expect(await accessOf(pre)).toEqual({
      people: [
        { id: "b", removed_at: removedAt },
        { id: "c", removed_at: null },
        { id: "e", removed_at: created_at },
      ],
      roles: [],
      changes: 4,
    });
  });

  it("RF-CF-24 (S7 SRV-4): with nothing changed in production it lists no change, whatever preproduction's own database has", async () => {
    const file = await broughtFrom(await production());
    const pre = await installedAs("preproduccion");
    // Someone taken away there as a test: in production they are still in.
    await addPerson(pre, "b", removedAt);
    expect(await prepare(pre, file)).toEqual({ status: 0, lines: [until, checked] });
    const { people, changes } = await accessOf(pre);
    expect([people[0], changes]).toEqual([{ id: "b", removed_at: null }, 0]);
  });

  it("RF-CF-22 (S7 SRV-2): what `bajar` adds has the ids and the names, never an email", async () => {
    const live = await production();
    await changeAfterCopy(live);
    const manifest = String(readFileSync((await broughtFrom(live)).replace(".db.gz", ".json")));
    expect(manifest).toContain("Usuario de prueba B");
    expect(manifest).not.toContain("@");
  });

  it.each([
    ["taken from Drive by hand", (manifest: Record<string, unknown>) => delete manifest["accessNow"]],
    [
      "whose list is not one",
      (manifest: Record<string, unknown>) => (manifest["accessNow"] = { removed: "nadie" }),
    ],
  ])(
    "RF-CF-22 (S7 SRV-2): a copy %s does not say who was removed: neither tried nor restored",
    async (_, edit) => {
      const file = await broughtFrom(await production());
      const json = file.replace(".db.gz", ".json");
      const manifest = JSON.parse(String(readFileSync(json))) as Record<string, unknown>;
      edit(manifest);
      writeFileSync(json, JSON.stringify(manifest));
      const pre = await installedAs("preproduccion");
      const refused = {
        status: 1,
        lines: [
          `La copia ${copyName} no dice a quiénes se sacó en producción después de hacerla: bajala con «backup-restore.sh bajar» en producción, con su aplicación al día. No se tocó nada.`,
        ],
      };
      expect(await prepare(pre, file)).toEqual(refused);
      expect(await restoreWith(pre, ["probar-archivo", file])).toEqual(refused);
      expect(filesOf(readyFile(pre))).toEqual([]);
    },
  );

  it("RF-CF-24 (S7 SRV-2): a copy whose .json is not JSON is refused the same way", async () => {
    const file = await broughtFrom(await production());
    writeFileSync(file.replace(".db.gz", ".json"), "no es JSON");
    const pre = await installedAs("preproduccion");
    expect((await prepare(pre, file)).status).toBe(1);
    expect(filesOf(readyFile(pre))).toEqual([]);
  });

  it("ADR-0048 §12: production restoring a file brought by hand still compares with its own database", async () => {
    const live = await production();
    const file = await broughtFrom(live);
    await changeAfterCopy(live);
    expect((await prepare(live, file)).lines).toContain(
      "Siguen sacadas las cuentas que se sacaron después de la copia: Usuario de prueba B.",
    );
  });
});

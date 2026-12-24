// RF-CF-14, RF-CF-20, RF-US-25, ADR-0048 §12 (S2 report 1 SRV-2, the owner's «Siguen sacadas»): restoring a copy
// keeps removed the accounts removed after it, and leaves the changes of roles and permissions made after it as the
// copy has them: the terminal lists them by profile name, never by email, and the restore notice says how many.
import { describe, expect, it } from "vitest";
import { noticesOf } from "@backend/app/noticesOf";
import type { CopyBench } from "./copyFixtures";
import { before, openReady, readyFile, restoreWith } from "./restoreFixtures";
import { restoreNotices } from "./restoreNotices";
import { benchWithCopies } from "./restoreTestFixtures";
import { runCopy } from "./runCopy";

const copyName = "ferrebress-pruebas-2026-12-21T0500Z-manual.db.gz";
const removedAt = "2026-12-21T06:00:00.000Z";
const created_at = "2026-12-16T15:00:00.000Z";

const addPerson = async (bench: CopyBench, id: string, removed_at: string | null = null): Promise<void> => {
  const name = `Usuario de prueba ${id.toUpperCase()}`;
  await bench.db
    .insertInto("authorized_user")
    .values({ id, email: `usuario-${id}@ejemplo.com`, name, created_at, removed_at })
    .execute();
};

// In the copy: B holds «Copias» (Copias de seguridad); C holds nothing; E was removed before it.
const copyWithPeople = async (): Promise<CopyBench> => {
  const bench = await benchWithCopies();
  const role = {
    id: "rol-copias",
    name: "Copias",
    name_key: "copias",
    description: "",
    version: 1,
    created_at,
  };
  await bench.db.insertInto("role").values(role).execute();
  await bench.db
    .insertInto("role_permission")
    .values({ role_id: role.id, permission: "backups.manage" })
    .execute();
  await addPerson(bench, "b");
  await addPerson(bench, "c");
  await addPerson(bench, "e", created_at);
  await bench.db.insertInto("user_role").values({ user_id: "b", role_id: role.id }).execute();
  bench.setNow("2026-12-21T05:00:00.000Z");
  await runCopy(bench.context, "manual");
  return bench;
};

// After the copy: B is removed (and loses its roles), C gets «Copias», and «Copias» changes its permissions.
const changeAfterCopy = async (bench: CopyBench): Promise<void> => {
  await bench.db
    .updateTable("authorized_user")
    .set({ removed_at: removedAt })
    .where("id", "=", "b")
    .execute();
  await bench.db.deleteFrom("user_role").where("user_id", "=", "b").execute();
  await bench.db.insertInto("user_role").values({ user_id: "c", role_id: "rol-copias" }).execute();
  await bench.db.deleteFrom("role_permission").where("role_id", "=", "rol-copias").execute();
  await bench.db
    .insertInto("role_permission")
    .values(["secrets.manage", "permiso.viejo"].map((permission) => ({ role_id: "rol-copias", permission })))
    .execute();
};

const accessOf = async (bench: CopyBench) => {
  const ready = openReady(bench);
  const people = await ready
    .selectFrom("authorized_user")
    .select(["id", "removed_at"])
    .where("id", "in", ["b", "c", "e"])
    .orderBy("id")
    .execute();
  const roles = await ready.selectFrom("user_role").selectAll().where("user_id", "in", ["b", "c"]).execute();
  const [row] = await ready.selectFrom("backup_run").select("reason_params").execute();
  await ready.destroy();
  return { people, roles, params: row?.reason_params };
};

describe("restoring and the access after the copy", () => {
  it("ADR-0048 §12, RF-US-25 (S2 report 1 SRV-2): an account removed after the copy stays removed, without its roles", async () => {
    const bench = await copyWithPeople();
    await changeAfterCopy(bench);
    const { status, lines } = await restoreWith(bench, ["preparar", copyName, readyFile(bench), before]);
    expect(status).toBe(0);
    expect(lines.join("\n")).not.toContain("@");
    expect(lines).toEqual([
      "Siguen sacadas las cuentas que se sacaron después de la copia: Usuario de prueba B.",
      "Estos cambios de roles y permisos son de después de la copia y quedan como estaban en ella; revisalos en Administración:",
      "- El rol «Copias» vuelve a tener el permiso «Copias de seguridad».",
      "- Usuario de prueba C deja de tener el rol «Copias».",
      "- El rol «Copias» deja de tener el permiso «permiso.viejo».",
      "- El rol «Copias» deja de tener el permiso «Claves de servicios».",
      `La copia ${copyName} está comprobada y lista para restaurar.`,
    ]);
    expect(await accessOf(bench)).toEqual({
      people: [
        { id: "b", removed_at: removedAt },
        { id: "c", removed_at: null },
        { id: "e", removed_at: created_at },
      ],
      roles: [],
      params: JSON.stringify({ before, changes: 4 }),
    });
  });

  it("RF-CF-20, ADR-0048 §12 (S2 report 1 SRV-2): the restore notice says how many changes were left as in the copy", async () => {
    const bench = await copyWithPeople();
    await changeAfterCopy(bench);
    await restoreWith(bench, ["preparar", copyName, readyFile(bench), before]);
    const ready = openReady(bench);
    const now = new Date("2026-12-21T07:00:00.000Z");
    await restoreNotices({ db: ready, clock: () => now, filesDir: bench.context.filesDir });
    const shown = await noticesOf(ready, {
      permissions: new Set(["backups.manage"]),
      now,
      places: ["backups"],
    });
    await ready.destroy();
    expect(shown.map(({ text }) => text)).toEqual([
      `Se restauró la copia ${copyName} desde la terminal del servidor. 4 cambios de roles o permisos hechos después de la copia quedaron como estaban en ella: revisalos en Administración.`,
    ]);
  });

  it("ADR-0048 §12 (S2 report 1 SRV-2): with nothing changed after the copy, it says nothing of the access", async () => {
    const bench = await copyWithPeople();
    expect((await restoreWith(bench, ["preparar", copyName, readyFile(bench), before])).lines).toEqual([
      `La copia ${copyName} está comprobada y lista para restaurar.`,
    ]);
  });
});

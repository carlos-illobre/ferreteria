// The two fixed roles of Ferrebress (RF-US-17, RF-US-21, ADR-0047 §6) as a migrated database has them: the
// Administrador with the ones permisos.md marks for it, and the SuperAdministrador with those and the exclusive ones.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { accessSetup } from "@backend/app/access";
import { listRoles } from "@modules/access/server/listRoles";
import { administratorPermissions, superAdministratorPermissions } from "@shared/roles/factoryRoles";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";
import { up } from "./202612191501_roles_fixed";

describe("roles_fixed", () => {
  it("RF-US-17: leaves the SuperAdministrador and the Administrador, new, with what each comes with", async () => {
    const db = openDatabase(":memory:");
    await migrate(db, migrationFiles);
    const roles = (await listRoles(db, accessSetup)).filter(({ isFixed }) => isFixed);
    expect(roles.map(({ id, name, version }) => [id, name, version])).toEqual([
      ["superAdmin", "SuperAdministrador", 1],
      ["admin", "Administrador", 1],
    ]);
    const [superAdmin, admin] = roles;
    expect(new Set(admin?.permissions)).toEqual(new Set(administratorPermissions));
    expect(new Set(superAdmin?.permissions)).toEqual(
      new Set([...superAdministratorPermissions, ...permissionCatalog.exclusive]),
    );
  });

  it("ADR-0047 §6: run again, it changes nothing", async () => {
    const db = openDatabase(":memory:");
    await migrate(db, migrationFiles);
    await db.deleteFrom("role_permission").where("permission", "=", "users.rolesSelf").execute();
    const before = await listRoles(db, accessSetup);
    await up(db as unknown as Kysely<unknown>);
    expect(await listRoles(db, accessSetup)).toEqual(before);
  });
});

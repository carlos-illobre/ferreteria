// The two fixed roles of Ferrebress (RF-US-17, RF-US-21, ADR-0047 §6) as a migrated database has them: the
// SuperAdministrador with the exclusive permissions and the Administrador with the ones permisos.md marks for it.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { accessSetup } from "@backend/app/access";
import { listRoles } from "@modules/access/server/listRoles";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";
import { up } from "./202612191501_roles_fixed";

describe("roles_fixed", () => {
  it("RF-US-17: leaves the SuperAdministrador and the Administrador, and no other role", async () => {
    const db = openDatabase(":memory:");
    await migrate(db, migrationFiles);
    expect(await listRoles(db, accessSetup)).toEqual([
      {
        id: "superAdmin",
        name: "SuperAdministrador",
        description: "",
        version: 1,
        isFixed: true,
        permissions: [
          "anomalies.security",
          "fixed.rolesOfAdmin",
          "fixed.giveAdmin",
          "fixed.giveSuperAdmin",
          "fixed.removeAccount",
          "backups.manage",
          "secrets.manage",
          "fixed.editAdmin",
          "audit.manage",
        ],
      },
      {
        id: "admin",
        name: "Administrador",
        description: "",
        version: 1,
        isFixed: true,
        permissions: [
          "anomalies.errors",
          "params.edit",
          "users.manage",
          "users.roles",
          "users.rolesSelf",
          "roles.manage",
        ],
      },
    ]);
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

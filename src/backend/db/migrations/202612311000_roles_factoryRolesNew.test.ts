// RF-US-37 (ADR-0064): the roles a new installation comes with.
import { expect, it } from "vitest";
import { accessSetup } from "@backend/app/access";
import { permissionsOf } from "@modules/access/server/permissionsOf";
import { administratorPermissions, businessRoles } from "@shared/roles/factoryRoles";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";

const may = (db: ReturnType<typeof openDatabase>, id: string): Promise<Set<string>> =>
  permissionsOf(db, id, accessSetup);

it("RF-US-37: a new installation has the four, and its Administrador only the system's parameters", async () => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  await db.insertInto("user_role").values({ user_id: "first", role_id: "admin" }).execute();
  expect(await may(db, "first")).toEqual(new Set(administratorPermissions));
  for (const { name: roleName, permissions } of businessRoles) {
    const { id } = await db
      .selectFrom("role")
      .select("id")
      .where("name", "=", roleName)
      .executeTakeFirstOrThrow();
    await db.insertInto("user_role").values({ user_id: roleName, role_id: id }).execute();
    expect(await may(db, roleName)).toEqual(new Set(permissions));
  }
});

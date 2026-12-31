// RF-AN-04 (ADR-0052 §1): the Administrador of a database that already had it gets «Errores de la aplicación» once;
// nothing else changes, and run again it changes nothing.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";
import type { Database } from "../schema";
import { up } from "./202612241200_anomalies_errorsOfAdmin";

const name = "202612241200_anomalies_errorsOfAdmin";
// As it was the day it went out: what came later has its own tests.
const files = Object.entries(migrationFiles).filter(([file]) => file <= name);
const before = Object.fromEntries(files.filter(([file]) => file !== name));
const until = Object.fromEntries(files);

const rolesIn = async (db: Kysely<Database>) => ({
  permissions: await db
    .selectFrom("role_permission")
    .selectAll()
    .orderBy("role_id")
    .orderBy("permission")
    .execute(),
  versions: await db.selectFrom("role").select(["id", "version"]).orderBy("id").execute(),
});

// As the server had it before: an Administrador already changed by hand, without the permission, and a common role.
const olderDatabase = async (): Promise<Kysely<Database>> => {
  const db = openDatabase(":memory:");
  await migrate(db, before);
  await db
    .deleteFrom("role_permission")
    .where("permission", "in", ["anomalies.errors", "roles.manage"])
    .execute();
  await db.updateTable("role").set({ version: 4 }).where("id", "=", "admin").execute();
  const role = {
    id: "r1",
    name: "Caja",
    name_key: "caja",
    description: "",
    version: 2,
    created_at: "2026-12-20",
  };
  await db.insertInto("role").values(role).execute();
  await db.insertInto("role_permission").values({ role_id: "r1", permission: "anomalies.view" }).execute();
  return db;
};

describe("anomalies_errorsOfAdmin", () => {
  it("RF-AN-04: the existing Administrador gets it, with a new version (RF-US-27); its other changes and the other roles stay", async () => {
    const db = await olderDatabase();
    const old = await rolesIn(db);
    await migrate(db, until);
    const now = await rolesIn(db);
    expect(now.permissions).toHaveLength(old.permissions.length + 1);
    expect(now.permissions).toEqual(
      expect.arrayContaining([...old.permissions, { role_id: "admin", permission: "anomalies.errors" }]),
    );
    expect(now.versions).toEqual([
      { id: "admin", version: 5 },
      { id: "r1", version: 2 },
      { id: "superAdmin", version: 1 },
    ]);
  });

  it("RF-AN-04: run again, or on a new server whose Administrador starts with it, it changes nothing", async () => {
    const db = await olderDatabase();
    await migrate(db, until);
    const once = await rolesIn(db);
    await up(db as unknown as Kysely<unknown>);
    expect(await rolesIn(db)).toEqual(once);
    const fresh = openDatabase(":memory:");
    await migrate(fresh, until);
    expect((await rolesIn(fresh)).versions).toEqual([
      { id: "admin", version: 1 },
      { id: "superAdmin", version: 1 },
    ]);
  });
});

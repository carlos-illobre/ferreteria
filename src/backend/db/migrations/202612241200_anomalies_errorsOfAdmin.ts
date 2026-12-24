// RF-AN-04 (ADR-0052 §1, ADR-0047 §6): the Administrador that already exists gets «Errores de la aplicación», as one
// created now starts with it. Its version goes up, as on every change of a role (RF-US-27: a page of Roles left open
// does not save the old list over it), and only if the permission was missing: run again, it changes nothing.
import type { Kysely } from "kysely";
import type { AccessTables } from "@modules/access/server/tables";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  const access = db as Kysely<AccessTables>;
  const { numInsertedOrUpdatedRows } = await access
    .insertInto("role_permission")
    .values({ role_id: "admin", permission: "anomalies.errors" })
    .onConflict((conflict) => conflict.doNothing())
    .executeTakeFirstOrThrow();
  if (!numInsertedOrUpdatedRows) return;
  await access
    .updateTable("role")
    .set((eb) => ({ version: eb("version", "+", 1) }))
    .where("id", "=", "admin")
    .execute();
};

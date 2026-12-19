// The two fixed roles, SuperAdministrador and Administrador with its initial permissions (RF-US-17, RF-US-21,
// ADR-0047 §6). Migrations have no clock: they take the instant they run at.
import type { Kysely } from "kysely";
import { accessSetup } from "@backend/app/access";
import { createFixedRoles } from "@modules/access/server/createFixedRoles";
import type { AccessTables } from "@modules/access/server/tables";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await createFixedRoles(db as Kysely<AccessTables>, {
    fixedRoles: accessSetup.fixedRoles,
    now: new Date().toISOString(),
  });
};

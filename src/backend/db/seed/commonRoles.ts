// The invented roles of the common data (ADR-0047 §6): test data, not roles of the system. «Todo el negocio» has
// every permission but those of Administración and Roles and the reserved ones (RF-RS-45); «Mostrador», only selling and the products, to try what
// someone does not see. Running it again changes nothing (testApp and the common seed both call it).
import type { Kysely } from "kysely";
import { accessSetup } from "@backend/app/access";
import { grantFixedRoles } from "@modules/access/server/grantFixedRoles";
import { roleNameKey } from "@modules/access/server/roleNameKey";
import type { PermissionId } from "@modules/access/shared/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

const ofAdmin = new Set(accessSetup.fixedRoles.flatMap(({ initialPermissions }) => initialPermissions));
const business = permissionCatalog.permissions
  .map(({ id }) => id)
  .filter(
    (id) => !permissionCatalog.exclusive.has(id) && !permissionCatalog.reserved.has(id) && !ofAdmin.has(id),
  );

const roles: { id: string; name: string; permissions: PermissionId[] }[] = [
  { id: commonIds.roles.business, name: "Todo el negocio", permissions: business },
  { id: commonIds.roles.counter, name: "Mostrador", permissions: ["sell.charge", "products.view"] },
];

// everything: both fixed roles and «Todo el negocio» (the first invented user, the tests' user); counter: «Mostrador».
export interface CommonRoleHolders {
  everything: string[];
  counter: string[];
}

export const commonRoles = async (
  db: Kysely<Database>,
  now: string,
  { everything, counter }: CommonRoleHolders,
): Promise<void> => {
  const rows = roles.map(({ id, name }) => ({ id, name, name_key: roleNameKey(name), description: "" }));
  await db
    .insertInto("role")
    .values(rows.map((row) => ({ ...row, version: 1, created_at: now })))
    .onConflict((conflict) => conflict.doNothing())
    .execute();
  const grants = roles.flatMap(({ id, permissions }) =>
    permissions.map((permission) => ({ role_id: id, permission })),
  );
  await db
    .insertInto("role_permission")
    .values(grants)
    .onConflict((conflict) => conflict.doNothing())
    .execute();
  for (const userId of everything) await grantFixedRoles(db, accessSetup.fixedRoles, userId);
  const held = [
    ...everything.map((user_id) => ({ user_id, role_id: commonIds.roles.business })),
    ...counter.map((user_id) => ({ user_id, role_id: commonIds.roles.counter })),
  ];
  await db
    .insertInto("user_role")
    .values(held)
    .onConflict((conflict) => conflict.doNothing())
    .execute();
};

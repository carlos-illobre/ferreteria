// CU-19 RF-US-16 RF-US-17: every role as Roles shows it (the access module's listRoles): the fixed ones first, with
// what the system says they are, how many people hold each and whether someone with Administrador does (ADR-0047 §2:
// then only «Roles de un Administrador» changes it).
import type { Kysely } from "kysely";
import { accessSetup } from "@backend/app/access";
import type { Database } from "@backend/db/schema";
import { listRoles } from "@modules/access/server/listRoles";
import { shownRole } from "@shared/roles/shownRole";
import type { Role } from "@shared/roles/types";

export const rolesOf = async (db: Kysely<Database>): Promise<Role[]> => {
  const counts = await db
    .selectFrom("user_role")
    .select((eb) => ["role_id", eb.fn.countAll<number>().as("people")])
    .groupBy("role_id")
    .execute();
  const people = new Map(counts.map(({ role_id, people }) => [role_id, Number(people)]));
  const ofAdmins = await db
    .selectFrom("user_role as held")
    .innerJoin("user_role as admin", "admin.user_id", "held.user_id")
    .select("held.role_id")
    .where("admin.role_id", "=", accessSetup.rules.giveRolesOfHolder.roleId)
    .execute();
  const heldByAdmin = new Set(ofAdmins.map(({ role_id }) => role_id));
  return (await listRoles(db, accessSetup)).map((role) => ({
    ...shownRole(role),
    people: people.get(role.id) ?? 0,
    ...(!role.isFixed && heldByAdmin.has(role.id) ? { isHeldByAdmin: true as const } : {}),
  }));
};

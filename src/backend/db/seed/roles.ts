// The invented data of Roles (CU-19 RF-US-28) for `pnpm dev:full` and the end-to-end tests: the common users'
// Google names, so the notices «sin permiso» name who can give a role. The roles themselves are common
// (commonRoles.ts).
import type { Kysely } from "kysely";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

export const seed = async (db: Kysely<Database>): Promise<void> => {
  for (const [index, id] of commonIds.users.entries())
    await db
      .updateTable("authorized_user")
      .set({ name: `Usuario de prueba ${index + 1}` })
      .where("id", "=", id)
      .execute();
};

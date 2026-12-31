// CU-19 RF-US-38: what one person who may sign in can do now, and which of their roles gives each thing, for whoever has «Ver
// qué puede hacer cada persona». Only that: the address and when they were last seen are in the list already.
import type { Context } from "hono";
import * as v from "valibot";
import { accessSetup } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { accessOf } from "@modules/access/server/accessOf";
import { listRoles } from "@modules/access/server/listRoles";
import { ApiError } from "@modules/request-guard/server/apiError";
import { userEmailSchema } from "@shared/admin/schemas";
import type { UserAccess } from "@shared/userAccess/types";

export const userAccessOf = async (c: Context<AppEnv>): Promise<UserAccess> => {
  const { db } = c.var;
  const asked = v.safeParse(userEmailSchema, { email: c.req.query("email") });
  if (!asked.success) throw new ApiError(400, "invalid_query", "The email is not valid.");
  const user = await db
    .selectFrom("authorized_user")
    .select(["id", "name"])
    .where("email", "=", asked.output.email)
    .where("removed_at", "is", null)
    .executeTakeFirst();
  if (!user) throw new ApiError(404, "user_not_found", "Nobody with that email may sign in.");
  const { roleIds, permissions } = await accessOf(db, user.id, accessSetup);
  const roles = (await listRoles(db, accessSetup))
    .filter(({ id }) => roleIds.includes(id))
    .map(({ id, name }) => ({ id, name }));
  return { name: user.name, roles, can: permissions };
};

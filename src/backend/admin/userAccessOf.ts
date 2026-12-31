// CU-19 RF-US-38: what one person who may sign in can do now, and which of their roles gives each thing, for whoever has «Ver
// qué puede hacer cada persona». Asked by the id of the account: an address is written in the logs of what is in between, and an
// email may not be there. Only that: the address and when they were last seen are in the list already.
import type { Context } from "hono";
import * as v from "valibot";
import { accessSetup } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { accessOf } from "@modules/access/server/accessOf";
import { listRoles } from "@modules/access/server/listRoles";
import { ApiError } from "@modules/request-guard/server/apiError";
import { idSchema } from "@shared/bounds/idSchema";
import type { UserAccess } from "@shared/userAccess/types";

export const userAccessOf = async (c: Context<AppEnv>): Promise<UserAccess> => {
  const { db } = c.var;
  const asked = v.safeParse(idSchema, c.req.query("id"));
  if (!asked.success) throw new ApiError(400, "invalid_query", "The id is not valid.");
  const user = await db
    .selectFrom("authorized_user")
    .select("name")
    .where("id", "=", asked.output)
    .where("removed_at", "is", null)
    .executeTakeFirst();
  if (!user) throw new ApiError(404, "user_not_found", "Nobody with that id may sign in.");
  const { roleIds, permissions } = await accessOf(db, asked.output, accessSetup);
  const roles = (await listRoles(db, accessSetup))
    .filter(({ id }) => roleIds.includes(id))
    .map(({ id, name }) => ({ id, name }));
  return { name: user.name, roles, can: permissions };
};

// CU-02: what Administración shows, by parts (ADR-0047 §3): the values in use and the categories of fixed costs,
// and who may sign in, each only to whoever may see it (adminParts).
import type { Context } from "hono";
import { costCategories } from "@backend/app/costCategories";
import type { AppEnv } from "@backend/app/appEnv";
import { canAny } from "@modules/access/shared/can";
import type { AdminParts } from "@shared/admin/types";
import { adminParts } from "./adminParts";
import { paramValues } from "./paramValues";
import { usersOf } from "./usersOf";

export const adminOf = async (c: Context<AppEnv>): Promise<AdminParts> => {
  const { db, permissions } = c.var;
  const params = canAny(permissions, adminParts.params)
    ? { values: await paramValues(db), categories: await costCategories(db) }
    : {};
  const users = canAny(permissions, adminParts.users) ? { users: await usersOf(c) } : {};
  return { ...params, ...users };
};

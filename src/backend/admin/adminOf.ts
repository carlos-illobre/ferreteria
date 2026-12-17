// CU-02: what Administración shows: the values in use, the categories of fixed costs and who may sign in.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import type { AdminData } from "@shared/admin/types";
import { categoriesOf } from "./categoriesOf";
import { paramValues } from "./paramValues";
import { usersOf } from "./usersOf";

export const adminOf = async (c: Context<AppEnv>): Promise<AdminData> => ({
  values: await paramValues(c.var.db),
  categories: await categoriesOf(c.var.db),
  users: await usersOf(c),
});

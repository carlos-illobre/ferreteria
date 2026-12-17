// RF-RE-03: a category of fixed costs taken out of the list; the costs saved with it keep its name.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import type { RemoveCategory } from "@shared/admin/types";
import { categoriesOf } from "./categoriesOf";

export const removeCategory = async (c: Context<AppEnv>, { name }: RemoveCategory): Promise<string[]> => {
  await c.var.db.deleteFrom("fixed_cost_category").where("name", "=", name).execute();
  return categoriesOf(c.var.db);
};

// RF-RE-03: a category of fixed costs taken out of the list; the costs saved with it keep its name. «Otros» stays
// always (409), so every cost has a category to go to.
import { costCategories } from "@backend/app/costCategories";
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { keptCategory } from "@shared/expenses/keptCategory";
import type { RemoveCategory } from "@shared/admin/types";

export const removeCategory = async (c: Context<AppEnv>, { name }: RemoveCategory): Promise<string[]> => {
  if (name === keptCategory)
    throw new ApiError(409, "category_kept", `The category «${keptCategory}» cannot be taken out.`);
  await c.var.db.deleteFrom("fixed_cost_category").where("name", "=", name).execute();
  return costCategories(c.var.db);
};

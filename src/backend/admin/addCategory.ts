// RF-RE-03: a category of fixed costs added at the end, or put back at its place by «Deshacer»; one already
// listed stays where it is.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import type { AddCategory } from "@shared/admin/types";
import { categoriesOf } from "./categoriesOf";

export const addCategory = async (c: Context<AppEnv>, { name, position }: AddCategory): Promise<string[]> => {
  await c.var.db.transaction().execute(async (trx) => {
    // Make room in SQL (ADR-0022 §5); a repeated name only leaves a gap, which keeps the order.
    await trx
      .updateTable("fixed_cost_category")
      .set((eb) => ({ position: eb("position", "+", 1) }))
      .where("position", ">=", position)
      .execute();
    await trx
      .insertInto("fixed_cost_category")
      .values({ name, position })
      .onConflict((conflict) => conflict.column("name").doNothing())
      .execute();
  });
  return categoriesOf(c.var.db);
};

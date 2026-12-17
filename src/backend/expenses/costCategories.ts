// RF-RE-03: Administración's categories of fixed costs, in their order. The same query as admin's categoriesOf:
// a feature folder cannot import another.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const costCategories = async (db: Kysely<Database>): Promise<string[]> => {
  const rows = await db
    .selectFrom("fixed_cost_category")
    .select("name")
    .orderBy("position")
    .orderBy("name")
    .execute();
  return rows.map(({ name }) => name);
};

// RF-RE-03: the categories of fixed costs, in their order (the five initial ones come with the database).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const categoriesOf = async (db: Kysely<Database>): Promise<string[]> => {
  const rows = await db
    .selectFrom("fixed_cost_category")
    .select("name")
    .orderBy("position")
    .orderBy("name")
    .execute();
  return rows.map(({ name }) => name);
};

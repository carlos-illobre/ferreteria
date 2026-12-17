// RF-RE-03: Administración's categories of fixed costs, in their order (the five initial ones come with the
// database). Administración lists and changes them; Costos fijos files each cost under one.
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

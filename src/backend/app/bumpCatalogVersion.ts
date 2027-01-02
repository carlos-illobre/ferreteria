// ADR-0029 §2: every change of a product row the devices keep raises the global catalog counter and stamps the
// rows with it, so a device asks only for what changed since the version it has. Returns the new version.
import type { SelectQueryBuilder, Transaction } from "kysely";
import type { Database } from "@backend/db/schema";

export const bumpCatalogVersion = async (
  trx: Transaction<Database>,
  // The ids, or the query that answers them.
  productIds: string[] | SelectQueryBuilder<Database, "product", { id: string }>,
): Promise<number> => {
  const { value } = await trx
    .updateTable("counter")
    .set((eb) => ({ value: eb("value", "+", 1) }))
    .where("name", "=", "catalog")
    .returning("value")
    .executeTakeFirstOrThrow();
  await trx.updateTable("product").set({ catalog_version: value }).where("id", "in", productIds).execute();
  return value;
};

// ADR-0029 §2: the catalog's version now, the global counter every change of a product row raises.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const catalogVersion = async (db: Kysely<Database>): Promise<number> => {
  const { value } = await db
    .selectFrom("counter")
    .select("value")
    .where("name", "=", "catalog")
    .executeTakeFirstOrThrow();
  return value;
};

// RF-CO-04: the supplier an invoice is saved with, by its name in the list; an unknown one is refused.
import type { Kysely } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";

export const supplierIdOf = async (db: Kysely<Database>, name: string): Promise<string> => {
  const supplier = await db.selectFrom("supplier").select("id").where("name", "=", name).executeTakeFirst();
  if (!supplier) throw new ApiError(400, "unknown_supplier", "The supplier is not in the list.");
  return supplier.id;
};

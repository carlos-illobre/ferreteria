// CU-06: an edit names a product that exists; otherwise it answers 404. Returns its name.
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";

export const productMustExist = async (trx: Transaction<Database>, productId: string): Promise<string> => {
  const found = await trx.selectFrom("product").select("name").where("id", "=", productId).executeTakeFirst();
  if (!found) throw new ApiError(404, "product_not_found", "The product does not exist.");
  return found.name;
};

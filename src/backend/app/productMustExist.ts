// CU-06: an edit names a product that exists; otherwise it answers 404.
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";

export const productMustExist = async (trx: Transaction<Database>, productId: string): Promise<void> => {
  const found = await trx.selectFrom("product").select("id").where("id", "=", productId).executeTakeFirst();
  if (!found) throw new ApiError(404, "product_not_found", "The product does not exist.");
};

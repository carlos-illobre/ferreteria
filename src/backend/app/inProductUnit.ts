// RF-VE-18, RF-IN-04, RF-IN-07, RF-IN-08: a quantity typed on a screen (a count, a minimum, a write-off), in the product's unit of now,
// though the screen showed it in another.
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import { productUnits } from "@shared/sell/productUnits";
import type { SaleUnit } from "@shared/sell/types";
import { soldByOf } from "./soldByOf";
import { unitOfRow } from "./unitOfRow";

export const inProductUnit = async (
  trx: Transaction<Database>,
  { productId, quantity, unit }: { productId: string; quantity: number; unit?: SaleUnit | null | undefined },
): Promise<number> => {
  const row = await trx
    .selectFrom("product")
    .select(["unit", "unit_content_milli"])
    .where("id", "=", productId)
    .executeTakeFirst();
  if (!row) throw new ApiError(404, "product_not_found", "The product does not exist.");
  const now = unitOfRow(row);
  return quantity * productUnits(await soldByOf(trx, { id: productId, ...now }, unit), now);
};

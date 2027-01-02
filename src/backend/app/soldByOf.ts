// RF-VE-18, ADR-0023 §8: what a quantity the device sends is in, by the unit its screen showed (none: units, what the list says).
// The product may have another one by now: how much that one brought is what the ledger says it did, never what the
// device says. One the product never had: 409.
import type { Kysely } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import type { SaleUnit, SoldBy } from "@shared/sell/types";
import { type OwnUnit, unitOfRow } from "./unitOfRow";

export const soldByOf = async (
  db: Kysely<Database>,
  product: SoldBy & { id: string },
  unit: SaleUnit | null | undefined,
): Promise<OwnUnit> => {
  if (!unit) return { unit: null, content: null };
  if (unit === product.unit) return { unit, content: product.content ?? null };
  const had = await db
    .selectFrom("stock_movement")
    .select(["unit", "unit_content_milli"])
    .where("product_id", "=", product.id)
    .where("kind", "=", "unit")
    .where("unit", "=", unit)
    .orderBy("created_at", "desc")
    .orderBy("id", "desc")
    .limit(1)
    .executeTakeFirst();
  if (!had) throw new ApiError(409, "unit_changed", "The product was never sold by that unit.");
  return unitOfRow(had);
};

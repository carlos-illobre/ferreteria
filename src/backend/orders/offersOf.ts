// RF-LP-16: the offers of a supplier's list still in force today, by product, shown while ordering (never in Vender).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { Offer } from "@shared/orders/types";

export const offersOf = async (
  db: Kysely<Database>,
  { supplier, today }: { supplier: string; today: string },
): Promise<Record<string, Offer>> => {
  const rows = await db
    .selectFrom("product")
    .innerJoin("supplier", "supplier.id", "product.supplier_id")
    .select(["product.id", "product.offer_price_e4", "product.offer_until_day"])
    .where("supplier.name", "=", supplier)
    .where("product.offer_price_e4", "is not", null)
    .where("product.offer_until_day", ">=", today)
    .$narrowType<{ offer_price_e4: number; offer_until_day: string }>()
    .execute();
  return Object.fromEntries(
    rows.map(({ id, offer_price_e4, offer_until_day }) => [
      id,
      { price: offer_price_e4 / 10_000, until: dayMonth(offer_until_day) },
    ]),
  );
};

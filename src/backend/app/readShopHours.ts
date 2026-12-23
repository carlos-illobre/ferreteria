// RF-CF-04, ADR-0048 §6: the shop's hours in use, from param (value_e4, ten-thousandths of a minute) or the initial
// ones. The copies read them too.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { ShopHours } from "@shared/shopHours/shopHours";
import { shopHoursOf, shopHoursParamIds } from "@shared/shopHours/shopHoursParams";

export const readShopHours = async (db: Kysely<Database>): Promise<ShopHours> => {
  const rows = await db
    .selectFrom("param")
    .select(["id", "value_e4"])
    .where("id", "in", shopHoursParamIds)
    .execute();
  return shopHoursOf(Object.fromEntries(rows.map(({ id, value_e4 }) => [id, value_e4 / 10_000])));
};

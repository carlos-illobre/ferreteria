// CU-04 RF-LP-07 P-12b: what one import changed, product by product: the ones whose price moved the most first
// (the screen shows only the first ones and finds any other by search), then the new and the discontinued by name.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { PriceChange } from "@shared/lists/types";

const sizeOf = ({ before, now }: PriceChange): number =>
  before === null || now === null ? -1 : Math.abs(now - before) / before;

const byChange = (one: PriceChange, other: PriceChange): number =>
  sizeOf(other) - sizeOf(one) || one.name.localeCompare(other.name, "es");

export const changesOf = async (db: Kysely<Database>, importId: string): Promise<PriceChange[]> => {
  const rows = await db
    .selectFrom("list_price_change")
    .innerJoin("product", "product.id", "list_price_change.product_id")
    .select(["product.id", "product.name", "product.code", "before_e4", "now_e4"])
    .where("import_id", "=", importId)
    .$narrowType<{ code: string }>()
    .execute();
  return rows
    .map((row) => ({
      name: row.name,
      code: row.code,
      before: row.before_e4 === null ? null : row.before_e4 / 10_000,
      now: row.now_e4 === null ? null : row.now_e4 / 10_000,
      productId: row.id,
    }))
    .sort(byChange);
};

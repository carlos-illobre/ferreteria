// GET /api/product/file (CU-06, CU-07, CU-08, RF-PR-02, RF-PR-03, RF-PR-04, RF-IN-11, P-03): all that is known of
// a product for its own screen, its price as the catalog prices it, and the markups offered; null when there is
// no such product.
import type { Kysely } from "kysely";
import { readParams } from "@backend/app/readParams";
import { rowOf } from "@backend/app/rowOf";
import type { Database } from "@backend/db/schema";
import type { ProductScreenData } from "@shared/product/types";
import { fileFacts } from "./fileFacts";
import { monthPrices } from "./monthPrices";

// RF-PR-02: the markups of Administración.
const markupsOf = async (db: Kysely<Database>): Promise<number[]> => {
  const { pcts0, pcts1, pcts2, pcts3, pcts4 } = await readParams(db);
  return [pcts0, pcts1, pcts2, pcts3, pcts4].map((value) => value / 10_000);
};

const productOf = (db: Kysely<Database>, productId: string) =>
  db
    .selectFrom("product")
    .innerJoin("supplier", "supplier.id", "product.supplier_id")
    .selectAll("product")
    .select("supplier.name as supplier_name")
    .where("product.id", "=", productId)
    .executeTakeFirst();

export const productFileData = async (
  db: Kysely<Database>,
  now: Date,
  productId: string,
): Promise<ProductScreenData | null> => {
  const found = await productOf(db, productId);
  if (!found) return null;
  const { supplier_name: supplier, ...product } = found;
  const [facts, priceHistory, markups] = await Promise.all([
    fileFacts(db, product),
    monthPrices(db, product, now),
    markupsOf(db),
  ]);
  const { listedAt, barcodes, lastOrderDiscountE2, countedAt, lastManualPrice } = facts;
  // RF-VE-10: the associated code first, so it is the one the product shows.
  const codes = [...barcodes]
    .sort((one, other) => Number(one.isFromList) - Number(other.isFromList))
    .map(({ code }) => code);
  const row = rowOf({ product, supplier, listedAt, barcodes: codes, lastOrderDiscountE2 });
  const file = {
    product: { ...row, lastManualPrice },
    shortName: product.name,
    status: product.status,
    countedAt,
    listSheet: product.list_sheet,
    priceHistory,
    barcodes,
    location: product.location,
    minStock: product.min_stock_milli === null ? null : product.min_stock_milli / 1000,
  };
  return { file, markups };
};

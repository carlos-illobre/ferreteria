// RF-VE-16, ADR-0034 §4: the catalog made ready to compare with what a paper says. For each page (some ten a day) and not kept: a
// kept one would take tens of megabytes all day. Under a second with 30,000 products, in which other requests go in between.
import type { Kysely } from "kysely";
import { yieldTurn } from "@backend/app/auditChainTurn";
import type { Database } from "@backend/db/schema";
import { type LikenessIndex, likenessIndex } from "@shared/likeness/likenessIndex";
import { type LikenessProduct, type ReadProduct, readProduct } from "@shared/likeness/readProduct";

const perTurn = 500;

// RF-VE-06: only what may be sold; a provisional product already linked is the listed one (RF-CO-08).
const sellable = async (db: Kysely<Database>): Promise<LikenessProduct[]> => {
  const rows = await db
    .selectFrom("product")
    .select(["id", "name", "brand", "presentation", "status"])
    .where("status", "!=", "notForSale")
    .where("linked_product_id", "is", null)
    .orderBy("id")
    .execute();
  return rows.map(({ status, ...row }) => ({ ...row, isDiscontinued: status === "discontinued" }));
};

export const readCatalogLikeness = async (db: Kysely<Database>): Promise<LikenessIndex<LikenessProduct>> => {
  const products = await sellable(db);
  const read: ReadProduct<LikenessProduct>[] = [];
  for (let from = 0; from < products.length; from += perTurn) {
    read.push(...products.slice(from, from + perTurn).map(readProduct));
    await yieldTurn();
  }
  return likenessIndex(read);
};

// ADR-0026 §6, ADR-0047 §3: every image request looks up the rows that name its hash (app/fileReaders.ts:
// product.photo_hash or thumb_hash, customer.logo_hash); an index on each keeps that a lookup, not a scan.
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.createIndex("product_photo_hash").on("product").column("photo_hash").execute();
  await db.schema.createIndex("product_thumb_hash").on("product").column("thumb_hash").execute();
  await db.schema.createIndex("customer_logo_hash").on("customer").column("logo_hash").execute();
};

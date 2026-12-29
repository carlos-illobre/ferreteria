// ADR-0029 §4 and §7: every product row with the catalog's version, gzipped: what a device downloads the first
// time, and what catalog.bytes measures on each list import (ADR-0024 §2).
import { gzipSync } from "node:zlib";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { FullCatalog } from "@shared/catalog/types";
import { bestSellersOf } from "./bestSellersOf";
import { catalogRows } from "./catalogRows";
import { catalogVersion } from "./catalogVersion";
import { databaseId } from "./databaseId";

export const fullCatalogGzip = async (db: Kysely<Database>, now: Date): Promise<Uint8Array<ArrayBuffer>> => {
  const version = await catalogVersion(db);
  const { rows } = await catalogRows(db, 0);
  const bestSellers = await bestSellersOf(db, now);
  const full: FullCatalog = { databaseId: await databaseId(db), version, rows, bestSellers };
  return gzipSync(JSON.stringify(full));
};

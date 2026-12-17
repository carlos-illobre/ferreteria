// GET /api/catalog/catalog (CU-06, RF-LP-08, RF-PR-02): what Productos shows besides the rows the device keeps:
// every supplier, also one without products, and the markups of Administración.
import type { Kysely } from "kysely";
import { markupsOf } from "@backend/app/markupsOf";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import type { CatalogScreenData } from "@shared/catalog/types";

export const catalogScreen = async (db: Kysely<Database>): Promise<CatalogScreenData> => {
  const suppliers = await db.selectFrom("supplier").select("name").orderBy("name").execute();
  return {
    suppliers: suppliers.map(({ name }) => name),
    markups: markupsOf(await readParams(db)),
  };
};

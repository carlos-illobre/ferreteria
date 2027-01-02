// RF-VE-18, ADR-0023 §8: how much of its unit what the list says brings, when a person chose the unit of a product; and, in each line sold and each
// movement of the stock, the unit it was in. Null in what is already written: as the list says. It adds columns (ADR-0021 §3).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("product").addColumn("unit_content_milli", "integer").execute();
  for (const table of ["sale_line", "stock_movement"]) {
    await db.schema.alterTable(table).addColumn("unit", "text").execute();
    await db.schema.alterTable(table).addColumn("unit_content_milli", "integer").execute();
  }
  // Of a change of unit: the minimum there was, for «Deshacer».
  await db.schema.alterTable("stock_movement").addColumn("min_before_milli", "integer").execute();
};

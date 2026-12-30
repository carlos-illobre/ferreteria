// RF-VE-10: a barcode taken off a product stays written as taken off, so the supplier's next list, which brings it again,
// does not put it back; was_removed: one taken off that was associated again, taken off once more when
// that is undone. It adds columns (ADR-0021 §3).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  for (const name of ["is_removed", "was_removed"])
    await db.schema
      .alterTable("product_barcode")
      .addColumn(name, "integer", (column) => column.notNull().defaultTo(0))
      .execute();
};

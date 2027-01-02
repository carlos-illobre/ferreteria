// RF-PR-16, RF-LP-05, ADR-0065: which products take the general VAT rate of Administración (their list does not say one), the
// rate it had before each change, and the VAT terms an order was sent with. It only adds (ADR-0021 §3): vat_rate_e2 stays the
// rate in use of every product, so the previous version goes on reading the right one.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

interface Before {
  product: { supplier_id: string; status: string; vat_rate_e2: number; is_vat_general: number };
  supplier_sheet: { supplier_id: string | null; state: string; parser_id: string | null };
}

// The parsers of this day that put a fixed 21 % because their list says no rate.
const withoutRate = ["erpa", "3ge"];

export const up = async (db: Kysely<Before>): Promise<void> => {
  await db.schema
    .alterTable("product")
    .addColumn("is_vat_general", "integer", (column) => column.notNull().defaultTo(0))
    .execute();
  await db.schema
    .alterTable("vat_rate_change")
    .addColumn("was_vat_general", "integer", (column) => column.notNull().defaultTo(0))
    .execute();
  await db.schema
    .createTable("general_vat_change")
    .addColumn("changed_at", "text", (column) => column.primaryKey().notNull())
    .addColumn("before_e2", "integer", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema.alterTable("purchase_order_line").addColumn("is_list_with_vat", "integer").execute();
  await db.schema.alterTable("purchase_order_line").addColumn("vat_rate_e2", "integer").execute();
  // Nothing tells the devices: no price changes.
  await db
    .updateTable("product")
    .set({ is_vat_general: 1 })
    .where("vat_rate_e2", "=", 2100)
    .where((eb) =>
      eb.or([
        eb("status", "=", "provisional"),
        eb(
          "supplier_id",
          "in",
          eb
            .selectFrom("supplier_sheet")
            .select("supplier_sheet.supplier_id")
            .where("supplier_sheet.state", "=", "current")
            .where("supplier_sheet.parser_id", "in", withoutRate)
            .$narrowType<{ supplier_id: string }>(),
        ),
      ]),
    )
    .execute();
};

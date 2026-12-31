// RF-VE-17: the product a person picked for each text written on paper, to choose it the next time.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("paper_text")
    .addColumn("text", "text", (column) => column.primaryKey())
    .addColumn("product_id", "text", (column) => column.notNull().references("product.id"))
    .addColumn("times", "integer", (column) => column.notNull())
    .addColumn("last_day", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("paper_text_last_day").on("paper_text").column("last_day").execute();
};

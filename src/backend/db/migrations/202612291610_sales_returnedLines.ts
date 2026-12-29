// RF-CC-04, RNF-20 `time.server`: what came back of a sold line, for what each customer owes, without going through every
// return for each line. Only a return writes it.
import type { Kysely } from "kysely";
import type { Database } from "../schema";

export const up = async (db: Kysely<Database>): Promise<void> => {
  await db.schema
    .createIndex("sale_return_line_sale_line_id")
    .on("sale_return_line")
    .column("sale_line_id")
    .execute();
};

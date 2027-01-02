// RF-VE-19: who charged each sale and, of one loaded from paper, who loaded it. Null: nobody knows, as in what the version before
// writes; of the sales from before, sell/onStart.ts says it when Actividad does. It only adds (ADR-0021 §3).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  for (const name of ["charged_by", "loaded_by"])
    await db.schema
      .alterTable("sale")
      .addColumn(name, "text", (column) => column.references("authorized_user.id"))
      .execute();
};

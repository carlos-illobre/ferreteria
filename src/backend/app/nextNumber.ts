// ADR-0022 §5: the next correlative number (order P-0045), raised and read in one statement, so two writers
// never get the same one.
import type { Transaction } from "kysely";
import type { Database } from "@backend/db/schema";

export const nextNumber = async (
  trx: Transaction<Database>,
  name: Exclude<Database["counter"]["name"], "catalog">,
): Promise<number> => {
  const { value } = await trx
    .updateTable("counter")
    .set((eb) => ({ value: eb("value", "+", 1) }))
    .where("name", "=", name)
    .returning("value")
    .executeTakeFirstOrThrow();
  return value;
};

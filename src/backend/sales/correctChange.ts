// RF-VE-13: the change of a cash register that opened by itself and is still open, and whether there was one to correct.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { ChangeOpening } from "@shared/sales/types";
import { toCents } from "@shared/units/toCents";

export const correctChange = async (
  db: Kysely<Database>,
  { day, change }: ChangeOpening,
): Promise<boolean> => {
  const { numUpdatedRows } = await db
    .updateTable("cash_register")
    .set({ change_cents: toCents(change) })
    .where("day", "=", day)
    .where("opening_sale_id", "is not", null)
    .where("closed_at", "is", null)
    .where("auto_closed_at", "is", null)
    .executeTakeFirstOrThrow();
  return numUpdatedRows > 0n;
};

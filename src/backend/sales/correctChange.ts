// RF-VE-13: the change of a cash register that opened by itself and nobody counted yet, and whether there was one to correct. If it closed by
// itself, what it should have had then moves with it (RF-VE-09), or its count would find a difference that is not.
import type { Kysely } from "kysely";
import { expectedCash } from "@backend/app/expectedCash";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import type { ChangeOpening } from "@shared/sales/types";
import { toCents } from "@shared/units/toCents";

export const correctChange = (db: Kysely<Database>, { day, change }: ChangeOpening): Promise<boolean> =>
  db.transaction().execute(async (trx) => {
    const register = await forUpdate(
      trx
        .selectFrom("cash_register")
        .select("auto_written_at")
        .where("day", "=", day)
        .where("opening_sale_id", "is not", null)
        .where("closed_at", "is", null),
    ).executeTakeFirst();
    if (!register) return false;
    await trx
      .updateTable("cash_register")
      .set({ change_cents: toCents(change) })
      .where("day", "=", day)
      .execute();
    if (!register.auto_written_at) return true;
    const rows = await expectedCash(trx, { day, change, until: register.auto_written_at });
    await trx.deleteFrom("cash_expected").where("day", "=", day).execute();
    await trx.insertInto("cash_expected").values(rows).execute();
    return true;
  });

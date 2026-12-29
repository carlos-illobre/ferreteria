// Tests only (ADR-0046): a year of invented use of the shop, for the tests that compare figures over many cases and the
// ones that time a requirement over a full database: its products and money (yearShopFixtures) and its sales
// (yearSalesFixtures). Always the same for the same size.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { insertAll, newDice, type Row, type YearSize } from "./yearDiceFixtures";
import { salesOf } from "./yearSalesFixtures";
import { addShop } from "./yearShopFixtures";

// today: its last day.
export const addYear = async (db: Kysely<Database>, today: string, size: YearSize): Promise<void> => {
  const dice = newDice(7);
  await addShop(db, { dice, today, size });
  const rows = salesOf(dice, today, size);
  await db.transaction().execute(async (trx) => {
    for (const table of [
      "sale",
      "sale_line",
      "sale_return",
      "sale_return_line",
      "stock_movement",
      "account_payment",
      "account_imputation",
    ] as const)
      await insertAll(trx, table, rows[table] as Row<typeof table>[]);
  });
};

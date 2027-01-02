// RF-VE-09: a day left open closes by itself when a later one sells: at the moment of its last sale, also one voided afterwards, with what each
// method should have had. Nobody counted the money, so it says neither that it matched nor that some is missing. What moved
// that day after that sale is counted: nothing of it arrived later.
import type { Selectable, Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import { businessDay } from "./businessDay";
import { cashCase, type CashSale } from "./cashCase";
import { expectedCash } from "./expectedCash";
import { openAnomaly } from "./openAnomaly";

type Register = Pick<Selectable<Database["cash_register"]>, "day" | "opened_at" | "change_cents">;

// A paper sale has no time: the one it was written at, if it was that same day.
const lastSaleAt = async (trx: Transaction<Database>, day: string): Promise<string | undefined> => {
  const sales = await trx
    .selectFrom("sale")
    .select(["sold_at", "created_at"])
    .where("day", "=", day)
    .execute();
  const moments = sales
    .map(({ sold_at, created_at }) => sold_at ?? created_at)
    .filter((at) => businessDay(new Date(at)) === day);
  return moments.sort().at(-1);
};

export const closeCashAlone = async (
  trx: Transaction<Database>,
  { day, opened_at, change_cents }: Register,
  sale: CashSale,
): Promise<void> => {
  const lastSale = await lastSaleAt(trx, day);
  const closedAt = lastSale ?? opened_at;
  const rows = await expectedCash(trx, day, change_cents / 100);
  await trx
    .updateTable("cash_register")
    .set({
      ...{ auto_closed_at: closedAt, auto_written_at: sale.writtenAt.toISOString() },
      auto_closing_sale_id: sale.saleId,
    })
    .where("day", "=", day)
    .execute();
  await trx.insertInto("cash_expected").values(rows).execute();
  const { data, ...common } = cashCase(day, sale);
  const expected = rows.map(({ payment_method, expected_cents }) => ({
    method: payment_method,
    amount: expected_cents / 100,
  }));
  await openAnomaly(trx, {
    ...common,
    type: "cashAutoClosed",
    data: { ...data, closedAt, hasSale: lastSale !== undefined, expected },
  });
};

// RF-VE-13, RF-VE-09 (ADR-0022 §5): what the cash registers do by themselves for a sale, in its transaction and before it: every earlier
// day left open closes, without counting, and the sale's day opens if it was not, at the time of the sale and with the change
// of the last opening. Whoever sells needs no permission of the cash for it. Done twice it does nothing, and with a clock that
// jumped, nothing either (RNF-33). Each one opens its anomaly.
import type { Transaction } from "kysely";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { businessDay } from "./businessDay";
import { cashCase, type CashSale } from "./cashCase";
import { closeCashAlone } from "./closeCashAlone";
import { isClockTrusted } from "./isClockTrusted";
import { lastCashChange } from "./lastCashChange";
import { openAnomaly } from "./openAnomaly";

const openDay = async (trx: Transaction<Database>, day: string, sale: CashSale): Promise<void> => {
  const change = await lastCashChange(trx);
  const { numInsertedOrUpdatedRows } = await trx
    .insertInto("cash_register")
    .values({
      ...{ day, opened_at: sale.soldAt.toISOString(), opened_by: sale.userId, change_cents: change },
      ...{ closed_at: null, closed_by: null, opening_sale_id: sale.saleId },
      ...{ auto_closed_at: null, auto_written_at: null, auto_closing_sale_id: null },
    })
    // The day is the key: of two first sales at once, one opens it.
    .onConflict((conflict) => conflict.column("day").doNothing())
    .executeTakeFirstOrThrow();
  if (numInsertedOrUpdatedRows === 0n) return;
  const { data, ...common } = cashCase(day, sale);
  await openAnomaly(trx, { ...common, type: "cashAutoOpened", data: { ...data, change: change / 100 } });
};

export const cashForSale = async (trx: Transaction<Database>, sale: CashSale): Promise<void> => {
  if (!(await isClockTrusted(trx))) return;
  const day = businessDay(sale.soldAt);
  const left = await forUpdate(
    trx
      .selectFrom("cash_register")
      .select(["day", "opened_at", "change_cents"])
      .where("day", "<", day)
      .where("closed_at", "is", null)
      .where("auto_closed_at", "is", null)
      .orderBy("day"),
  ).execute();
  for (const register of left) await closeCashAlone(trx, register, sale);
  await openDay(trx, day, sale);
};

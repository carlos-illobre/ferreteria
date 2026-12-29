// CU-25, RF-SC-15, RF-VE-09: the sales of a day made before its cash was closed that arrived after it: made without internet, or
// recorded by whoever reviewed them. They count as in «Tendría que haber»: not the voided ones nor what was given back, and
// not on account, which is not in the cash.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { soldWith } from "@shared/sales/cashTotals";
import { countedMethods, type LateSales } from "@shared/sales/types";
import { daySales } from "./daySales";

const lateIds = async (db: Kysely<Database>, day: string, closedAt: string): Promise<string[]> => {
  const rows = await db
    .selectFrom("sale")
    .select("id")
    .where("day", "=", day)
    .where("sold_at", "<", closedAt)
    .where("created_at", ">", closedAt)
    .where("voided_at", "is", null)
    .where("payment_method", "in", countedMethods)
    .execute();
  return rows.map(({ id }) => id);
};

export const lateSales = async (
  db: Kysely<Database>,
  day: string,
  closedAt: string,
): Promise<LateSales | null> => {
  const ids = new Set(await lateIds(db, day, closedAt));
  if (ids.size === 0) return null;
  const late = (await daySales(db, day)).filter(({ id }) => ids.has(id));
  const amounts = countedMethods.map((method) => ({
    paymentMethod: method,
    amount: soldWith(late, method),
  }));
  return { count: ids.size, amounts: amounts.filter(({ amount }) => amount !== 0) };
};

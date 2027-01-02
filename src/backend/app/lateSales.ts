// CU-25, RF-SC-15, RF-VE-09: the sales of a day made before its cash was closed that arrived after it: made without internet, or
// recorded by whoever reviewed them. They count as in «Tendría que haber»: less what was given back that same day (not one
// voided then), and not on account, which is not in the cash. One loaded from paper says no time: after a count, whoever counted had its
// money in the drawer; after a close by itself (isPaperToo), it came later too.
import type { Kysely } from "kysely";
import { businessDay } from "./businessDay";
import type { Database } from "@backend/db/schema";
import { takenWith } from "@shared/sales/cashTotals";
import { countedMethods, type LateSales } from "@shared/sales/types";
import { daySales } from "./daySales";

interface Closing {
  day: string;
  closedAt: string;
  isPaperToo?: boolean;
}

const lateIds = async (db: Kysely<Database>, { day, closedAt, isPaperToo }: Closing): Promise<string[]> => {
  const rows = await db
    .selectFrom("sale")
    .select(["id", "voided_at"])
    .where("day", "=", day)
    .where((eb) => eb.or([eb("sold_at", "<", closedAt), ...(isPaperToo ? [eb("sold_at", "is", null)] : [])]))
    .where("created_at", ">", closedAt)
    .where("payment_method", "in", countedMethods)
    .execute();
  return rows
    .filter(({ voided_at }) => voided_at === null || businessDay(new Date(voided_at)) !== day)
    .map(({ id }) => id);
};

export const lateSales = async (db: Kysely<Database>, closing: Closing): Promise<LateSales | null> => {
  const ids = new Set(await lateIds(db, closing));
  if (ids.size === 0) return null;
  const late = (await daySales(db, closing.day)).filter(({ id }) => ids.has(id));
  const amounts = countedMethods.map((method) => ({
    paymentMethod: method,
    amount: takenWith(late, method),
  }));
  return { count: ids.size, amounts: amounts.filter(({ amount }) => amount !== 0) };
};

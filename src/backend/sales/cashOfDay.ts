// RF-VE-13, RF-VE-09: the cash register of a day as the screen shows it: when it was opened, by whom and with
// how much change, and its close with the differences counted (none: everything matched) and what arrived after it.
import type { Kysely } from "kysely";
import { shopClock } from "@backend/app/shopClock";
import type { Database } from "@backend/db/schema";
import type { CashClose, CashOpening } from "@shared/sales/types";
import { lateSales } from "./lateSales";

type Db = Kysely<Database>;

const emailOf = async (db: Db, userId: string): Promise<string> => {
  const user = await db
    .selectFrom("authorized_user")
    .select("email")
    .where("id", "=", userId)
    .executeTakeFirstOrThrow();
  return user.email;
};

const differencesOf = async (db: Db, day: string): Promise<CashClose["differences"]> => {
  const counts = await db
    .selectFrom("cash_count")
    .select(["payment_method", "expected_cents", "counted_cents"])
    .where("day", "=", day)
    .orderBy("payment_method")
    .execute();
  return counts
    .filter((count) => count.counted_cents !== count.expected_cents)
    .map((count) => ({
      paymentMethod: count.payment_method,
      amount: (count.counted_cents - count.expected_cents) / 100,
    }));
};

export const cashOfDay = async (
  db: Db,
  day: string,
): Promise<{ opening: CashOpening | null; close: CashClose | null }> => {
  const register = await db.selectFrom("cash_register").selectAll().where("day", "=", day).executeTakeFirst();
  if (!register) return { opening: null, close: null };
  const opening = {
    time: shopClock(new Date(register.opened_at)),
    by: await emailOf(db, register.opened_by),
    change: register.change_cents / 100,
  };
  if (!register.closed_at || !register.closed_by) return { opening, close: null };
  const close = {
    time: shopClock(new Date(register.closed_at)),
    by: await emailOf(db, register.closed_by),
    differences: await differencesOf(db, day),
    late: await lateSales(db, day, register.closed_at),
  };
  return { opening, close };
};

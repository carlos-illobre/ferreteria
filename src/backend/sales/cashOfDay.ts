// RF-VE-13, RF-VE-09: the cash register of a day as the screen shows it: when it was opened, by whom and with
// how much change, and its close with the differences counted (none: everything matched) and what arrived after it; or that it
// closed by itself and nobody counted it.
import type { Kysely, Selectable } from "kysely";
import { lateSales } from "@backend/app/lateSales";
import { shopClock } from "@backend/app/shopClock";
import { uncountedCash } from "@backend/app/uncountedCash";
import type { Database } from "@backend/db/schema";
import { sumBy } from "@shared/arrays/sumBy";
import type { CashClose, CashUncounted, DayCash } from "@shared/sales/types";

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

type Register = Selectable<Database["cash_register"]>;

const closeOf = async (db: Db, { day, closed_at, closed_by }: Register): Promise<CashClose | null> => {
  if (!closed_at || !closed_by) return null;
  return {
    time: shopClock(new Date(closed_at)),
    by: await emailOf(db, closed_by),
    differences: await differencesOf(db, day),
    late: await lateSales(db, { day, closedAt: closed_at }),
  };
};

const uncountedOf = async (db: Db, register: Register): Promise<CashUncounted | null> => {
  if (register.closed_at) return null;
  const cash = await uncountedCash(db, register);
  if (!cash) return null;
  const { closedAt, closedWith, expected, late } = cash;
  const total = sumBy(expected, ({ amount }) => amount);
  return { time: shopClock(new Date(closedAt)), closedWith, expected: total, late };
};

export const cashOfDay = async (db: Db, day: string): Promise<DayCash> => {
  const register = await db.selectFrom("cash_register").selectAll().where("day", "=", day).executeTakeFirst();
  if (!register) return { opening: null, close: null, uncounted: null };
  const opening = {
    time: shopClock(new Date(register.opened_at)),
    by: await emailOf(db, register.opened_by),
    change: register.change_cents / 100,
    ...(register.opening_sale_id !== null && { isAutomatic: true }),
  };
  return { opening, close: await closeOf(db, register), uncounted: await uncountedOf(db, register) };
};

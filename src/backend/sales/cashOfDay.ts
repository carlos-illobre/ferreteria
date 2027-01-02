// RF-VE-13, RF-VE-09: the cash register of a day as the screen shows it: when it was opened, by whom and with
// how much change, and its close with the differences counted (none: everything matched) and what arrived after it; or that it
// closed by itself and nobody counted it.
import type { Kysely, Selectable } from "kysely";
import { shopClock } from "@backend/app/shopClock";
import type { Database } from "@backend/db/schema";
import { sumBy } from "@shared/arrays/sumBy";
import type { CashClose, CashOpening, CashUncounted } from "@shared/sales/types";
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

type Register = Selectable<Database["cash_register"]>;

const closeOf = async (db: Db, { day, closed_at, closed_by }: Register): Promise<CashClose | null> => {
  if (!closed_at || !closed_by) return null;
  return {
    time: shopClock(new Date(closed_at)),
    by: await emailOf(db, closed_by),
    differences: await differencesOf(db, day),
    late: await lateSales(db, day, closed_at),
  };
};

// Late is what came after it was really written: until then, everything of that day was counted.
const uncountedOf = async (
  db: Db,
  { day, closed_at, opened_at, opening_sale_id, auto_closed_at, auto_written_at }: Register,
): Promise<CashUncounted | null> => {
  if (closed_at || !auto_closed_at || !auto_written_at) return null;
  const expected = await db
    .selectFrom("cash_expected")
    .select("expected_cents")
    .where("day", "=", day)
    .execute();
  return {
    time: shopClock(new Date(auto_closed_at)),
    hasSale: opening_sale_id !== null || auto_closed_at !== opened_at,
    expected: sumBy(expected, ({ expected_cents }) => expected_cents) / 100,
    late: await lateSales(db, day, auto_written_at),
  };
};

export interface DayCash {
  opening: CashOpening | null;
  close: CashClose | null;
  uncounted: CashUncounted | null;
}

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

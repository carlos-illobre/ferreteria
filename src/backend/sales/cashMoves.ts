// RF-VE-09, RF-VE-08, RF-CC-03: the money that enters or leaves the cash of a day besides what it sold: what customers
// paid of their accounts that day, and what was given back that day, of an account or of a sale of another day.
import type { Kysely } from "kysely";
import { dayEnd } from "@backend/app/dayEnd";
import type { Database } from "@backend/db/schema";
import { addDays } from "@modules/es-ar/shared/addDays";
import { sumBy } from "@shared/arrays/sumBy";
import { countedMethods, type CashMoves, type MethodAmount } from "@shared/sales/types";

type Db = Kysely<Database>;

interface Move {
  payment_method: MethodAmount["paymentMethod"];
  cents: number;
}

const accountPaid = (db: Db, day: string): Promise<Move[]> =>
  db
    .selectFrom("account_payment")
    .select(["payment_method", "amount_cents as cents"])
    .where("day", "=", day)
    .execute();

const accountGivenBack = (db: Db, day: string): Promise<Move[]> =>
  db
    .selectFrom("account_refund as refund")
    .innerJoin("account_payment as payment", "payment.id", "refund.payment_id")
    .select(["payment.payment_method", "refund.amount_cents as cents"])
    .where("refund.day", "=", day)
    .execute();

const returnedOfOtherDays = (db: Db, day: string): Promise<Move[]> =>
  db
    .selectFrom("sale_return as back")
    .innerJoin("sale", "sale.id", "back.sale_id")
    .select(["sale.payment_method", "back.amount_cents as cents"])
    .where("back.day", "=", day)
    .where("sale.day", "!=", day)
    .execute();

// Voided, what its returns had not given back yet; not one whose money was not given back (RF-VE-08).
const voidedOfOtherDays = async (db: Db, day: string): Promise<Move[]> => {
  const rows = await db
    .selectFrom("sale")
    .select(["payment_method", "total_cents", "voided_at"])
    .select((eb) =>
      eb
        .selectFrom("sale_return as back")
        .select((sum) => sum.fn.sum<number | string | null>("back.amount_cents").as("cents"))
        .whereRef("back.sale_id", "=", "sale.id")
        .as("returned_cents"),
    )
    .where("voided_at", ">", dayEnd(addDays(day, -1)).toISOString())
    .where("voided_at", "<=", dayEnd(day).toISOString())
    .where("day", "!=", day)
    .where((eb) => eb.or([eb("is_void_money_back", "is", null), eb("is_void_money_back", "=", 1)]))
    .execute();
  return rows.map((row) => ({
    payment_method: row.payment_method,
    cents: row.total_cents - Number(row.returned_cents ?? 0),
  }));
};

// What is sold on account is owed: only its payments are money.
const byMethod = (moves: Move[]): MethodAmount[] =>
  countedMethods
    .map((paymentMethod) => ({
      paymentMethod,
      amount:
        sumBy(
          moves.filter(({ payment_method }) => payment_method === paymentMethod),
          ({ cents }) => cents,
        ) / 100,
    }))
    .filter(({ amount }) => amount !== 0);

export const cashMoves = async (db: Db, day: string): Promise<CashMoves> => {
  const [paid, ofAccounts, returned, voided] = await Promise.all([
    accountPaid(db, day),
    accountGivenBack(db, day),
    returnedOfOtherDays(db, day),
    voidedOfOtherDays(db, day),
  ]);
  return { paid: byMethod(paid), givenBack: byMethod([...ofAccounts, ...returned, ...voided]) };
};

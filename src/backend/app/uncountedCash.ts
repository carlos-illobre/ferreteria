// RF-VE-09: a cash register that closed by itself and nobody counted, as the screen and its anomaly say it: when and with what it closed, what
// each method should have had then and what came after it was written. null: it never
// closed by itself.
import type { Kysely, Selectable } from "kysely";
import type { Database } from "@backend/db/schema";
import type { CashUncounted, LateSales } from "@shared/sales/types";
import type { PaymentMethodId } from "@shared/sell/types";
import { lateSales } from "./lateSales";

type Db = Kysely<Database>;
type Register = Selectable<Database["cash_register"]>;

export interface UncountedCash {
  closedAt: string;
  closedWith: CashUncounted["closedWith"];
  // In pesos.
  expected: { method: PaymentMethodId; amount: number }[];
  late: LateSales | null;
}

const hasPaper = async (db: Db, day: string): Promise<boolean> =>
  Boolean(
    await db
      .selectFrom("sale")
      .select("id")
      .where("day", "=", day)
      .where("is_paper", "=", 1)
      .executeTakeFirst(),
  );

// Closed at its own opening, it had no sale with a time of that day: all came from paper on another one, or there were none.
const closedWithOf = async (db: Db, register: Register): Promise<CashUncounted["closedWith"]> => {
  const { day, opened_at, opening_sale_id, auto_closed_at } = register;
  if (opening_sale_id !== null || auto_closed_at !== opened_at) return "sale";
  return (await hasPaper(db, day)) ? "paper" : "none";
};

export const uncountedCash = async (db: Db, register: Register): Promise<UncountedCash | null> => {
  const { day, auto_closed_at: closedAt, auto_written_at: writtenAt } = register;
  if (!closedAt || !writtenAt) return null;
  const rows = db.selectFrom("cash_expected").select(["payment_method", "expected_cents"]);
  const expected = await rows.where("day", "=", day).execute();
  return {
    closedAt,
    closedWith: await closedWithOf(db, register),
    expected: expected.map((row) => ({ method: row.payment_method, amount: row.expected_cents / 100 })),
    late: await lateSales(db, { day, closedAt: writtenAt, isPaperToo: true }),
  };
};

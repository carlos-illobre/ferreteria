// RF-VE-09: what each method of a day's cash register should have, in cents, by the same rule the screen shows (shared cashTotals): for the
// close that is counted and the one that is not.
import type { Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import { expectedWith } from "@shared/sales/cashTotals";
import { countedMethods } from "@shared/sales/types";
import type { PaymentMethodId } from "@shared/sell/types";
import { toCents } from "@shared/units/toCents";
import { cashMoves } from "./cashMoves";
import { daySales } from "./daySales";

export interface ExpectedCash {
  day: string;
  payment_method: PaymentMethodId;
  expected_cents: number;
}

const writtenAfter = async (trx: Transaction<Database>, day: string, until: string): Promise<Set<string>> => {
  const sales = trx.selectFrom("sale").select("id").where("day", "=", day).where("created_at", ">", until);
  return new Set((await sales.execute()).map(({ id }) => id));
};

// change, in pesos; until, only what was written by then.
export const expectedCash = async (
  trx: Transaction<Database>,
  { day, change, until }: { day: string; change: number; until?: string },
): Promise<ExpectedCash[]> => {
  const later = until ? await writtenAfter(trx, day, until) : new Set<string>();
  const sales = (await daySales(trx, day)).filter(({ id }) => !later.has(id));
  const found = { sales, moves: await cashMoves(trx, day) };
  return countedMethods.map((method) => ({
    day,
    payment_method: method,
    expected_cents: toCents(expectedWith(found, method, change)),
  }));
};

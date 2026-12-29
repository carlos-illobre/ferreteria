// CU-14, RF-CC-03: what the account customers paid in each of the last six months, this one last («Jul» … «Dic»),
// by the business day of each payment, less what was given back to them, by the day it was (RF-VE-08).
import type { Kysely } from "kysely";
import { monthName } from "@backend/app/monthName";
import type { Database } from "@backend/db/schema";
import type { MonthCollected } from "@shared/customers/types";
import { lastSixMonths } from "./lastSixMonths";

// «diciembre» → «Dic».
const shortName = (month: string): string => {
  const name = monthName(month);
  return `${name.charAt(0).toUpperCase()}${name.slice(1, 3)}`;
};

export const collectedByMonth = async (db: Kysely<Database>, today: string): Promise<MonthCollected[]> => {
  const months = lastSixMonths(today);
  const rowsOf = (table: "account_payment" | "account_refund") =>
    db
      .selectFrom(table)
      .select(["day", "amount_cents"])
      .where("day", ">=", `${String(months[0])}-01`)
      .execute();
  const [paid, back] = await Promise.all([rowsOf("account_payment"), rowsOf("account_refund")]);
  const moves = [...paid, ...back.map((each) => ({ ...each, amount_cents: -each.amount_cents }))];
  return months.map((month) => ({
    month: shortName(month),
    amount:
      moves
        .filter(({ day }) => day.startsWith(month))
        .reduce((sum, { amount_cents }) => sum + amount_cents, 0) / 100,
  }));
};

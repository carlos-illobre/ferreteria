// CU-14, RF-CC-03: what the account customers paid in each of the last six months, this one last («Jul» … «Dic»),
// by the business day of each payment.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { MonthCollected } from "@shared/customers/types";
import { lastSixMonths } from "./lastSixMonths";

const names = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export const collectedByMonth = async (db: Kysely<Database>, today: string): Promise<MonthCollected[]> => {
  const months = lastSixMonths(today);
  const payments = await db
    .selectFrom("account_payment")
    .select(["day", "amount_cents"])
    .where("day", ">=", `${String(months[0])}-01`)
    .execute();
  return months.map((month) => ({
    month: String(names[Number(month.slice(5, 7)) - 1]),
    amount:
      payments
        .filter(({ day }) => day.startsWith(month))
        .reduce((sum, { amount_cents }) => sum + amount_cents, 0) / 100,
  }));
};

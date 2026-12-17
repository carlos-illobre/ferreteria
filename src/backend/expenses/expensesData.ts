// The screen Costos fijos (CU-15, RF-RE-03): the costs of the business month, the paid ones by the day they were
// paid and the recurring ones still to confirm, with Administración's categories.
import { costCategories } from "@backend/app/costCategories";
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { monthName } from "@backend/app/monthName";
import type { Database } from "@backend/db/schema";
import { monthSpend } from "@backend/reading/monthSpend";
import type { ExpensesData } from "@shared/expenses/types";

import { costOf } from "./costOf";

export const expensesData = async (db: Kysely<Database>, now: Date): Promise<ExpensesData> => {
  const today = businessDay(now);
  const month = today.slice(0, 7);
  const rows = await db
    .selectFrom("fixed_cost")
    .selectAll()
    .where("month", "=", month)
    .orderBy("paid_day")
    .orderBy("created_at")
    .execute();
  return {
    costs: rows.filter(({ paid_day }) => paid_day !== null).map(costOf),
    recurring: rows
      .filter(({ paid_day }) => paid_day === null)
      .map(({ id, category, name, amount_cents }) => ({ id, category, name, amount: amount_cents / 100 })),
    categories: await costCategories(db),
    today,
    monthName: monthName(month),
    spend: await monthSpend(db, now),
  };
};

// POST /api/sales/open (CU-10, RF-VE-13; ADR-0022 §5): the cash register of a day opens at the time given on the
// shop's clock, with the change in the drawer and who opened it. One per day: opening it again answers 409; a
// day after today cannot be opened. If a sale opened it meanwhile, by itself, it stays so with the change given here.
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { businessDay } from "@backend/app/businessDay";
import { toCents } from "@shared/units/toCents";
import type { CashOpening, OpenCash } from "@shared/sales/types";
import { cashOfDay } from "./cashOfDay";
import { correctChange } from "./correctChange";

// Argentina keeps UTC-3 all year (ADR-0023 §5).
const instantOf = (day: string, time: string): string => new Date(`${day}T${time}:00-03:00`).toISOString();

export const openCash = async (c: Context<AppEnv>, { day, time, change }: OpenCash): Promise<CashOpening> => {
  const { db } = c.var;
  if (day > businessDay(c.var.clock())) throw new ApiError(400, "future_day", "That day has not come yet.");
  // The day is the key: inserting it twice touches nothing the second time.
  const { numInsertedOrUpdatedRows } = await db
    .insertInto("cash_register")
    .values({
      ...{ day, opened_at: instantOf(day, time), opened_by: c.var.session.userId },
      ...{ change_cents: toCents(change), closed_at: null, closed_by: null },
      ...{ opening_sale_id: null, auto_closed_at: null, auto_written_at: null, auto_closing_sale_id: null },
    })
    .onConflict((conflict) => conflict.column("day").doNothing())
    .executeTakeFirstOrThrow();
  if (numInsertedOrUpdatedRows === 0n) {
    if (!(await correctChange(db, { day, change })))
      throw new ApiError(409, "cash_already_open", "The cash register of that day was already opened.");
    auditSummary({ type: "sales.cashChangeCorrected" });
  }
  return (await cashOfDay(db, day)).opening as CashOpening;
};

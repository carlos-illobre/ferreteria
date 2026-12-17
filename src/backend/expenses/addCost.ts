// RF-RE-03 RF-GE-07: a fixed cost paid (taxes too), in one of Administración's categories, in the month of the day
// it was paid; a recurring one is created again each month (daily/fixedCosts.ts). The reading of its receipt is
// ended, so its photo is deleted (ADR-0026 §2).
import { costCategories } from "@backend/app/costCategories";
import type { Context } from "hono";
import { ApiError } from "@backend/app/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { newId } from "@backend/app/newId";
import { endReading } from "@backend/reading/endReading";
import type { AddCost, FixedCost } from "@shared/expenses/types";
import { toCents } from "@shared/units/toCents";

export const addCost = async (c: Context<AppEnv>, cost: AddCost): Promise<FixedCost> => {
  const { db, filesDir } = c.var;
  if (!(await costCategories(db)).includes(cost.category))
    throw new ApiError(400, "unknown_category", "The category is not one of Administración's.");
  const now = c.var.clock();
  const id = newId(now);
  await db
    .insertInto("fixed_cost")
    .values({
      ...{ id, category: cost.category, name: cost.name, amount_cents: toCents(cost.amount) },
      ...{ paid_day: cost.paidOn, month: cost.paidOn.slice(0, 7), is_recurring: cost.isRecurring ? 1 : 0 },
      ...{ recurring_from_id: null, receipt_name: cost.receiptName, created_at: now.toISOString() },
    })
    .execute();
  if (cost.reading) await endReading(db, filesDir, cost.reading);
  const { category, name, paidOn, amount, isRecurring, receiptName } = cost;
  return { id, category, name, paidOn, amount, isRecurring, receiptName };
};

// RF-RE-03: a paid fixed_cost row as the screen shows it, in pesos (only paid ones come here).
import type { Selectable } from "kysely";
import type { Database } from "@backend/db/schema";
import type { FixedCost } from "@shared/expenses/types";

export const costOf = (row: Selectable<Database["fixed_cost"]>): FixedCost => ({
  id: row.id,
  category: row.category,
  name: row.name,
  paidOn: String(row.paid_day),
  amount: row.amount_cents / 100,
  isRecurring: row.is_recurring === 1,
  receiptName: row.receipt_name,
});

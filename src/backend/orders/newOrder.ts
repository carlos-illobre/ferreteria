// CU-12: a new order to a supplier starts as its draft, numbered from the «order» counter (ADR-0022 §5), with the
// discount of its last order (RF-CO-05) and expected in three days. A supplier has one draft: if it already has one,
// that one.
import type { Context } from "hono";
import type { Transaction } from "kysely";
import { ApiError } from "@backend/app/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { newId } from "@backend/app/newId";
import { nextNumber } from "@backend/app/nextNumber";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { addDays } from "@shared/dates/addDays";
import type { Order } from "@shared/orders/types";
import { readOrder } from "./readOrders";

type Trx = Transaction<Database>;

// RF-CO-05: the one of the last order sent to the supplier; 0 with none.
const lastDiscountE2 = async (trx: Trx, supplierId: string): Promise<number> => {
  const last = await trx
    .selectFrom("purchase_order")
    .select("discount_e2")
    .where("supplier_id", "=", supplierId)
    .where("status", "in", ["sent", "partial", "received"])
    .orderBy("number", "desc")
    .executeTakeFirst();
  return last?.discount_e2 ?? 0;
};

const supplierIdOf = async (trx: Trx, name: string): Promise<string> => {
  const found = await trx.selectFrom("supplier").select("id").where("name", "=", name).executeTakeFirst();
  if (!found) throw new ApiError(404, "supplier_not_found", "The supplier does not exist.");
  return found.id;
};

const insertDraft = async (
  trx: Trx,
  { supplierId, now }: { supplierId: string; now: Date },
): Promise<number> => {
  const number = await nextNumber(trx, "order");
  const today = businessDay(now);
  await trx
    .insertInto("purchase_order")
    .values({
      id: newId(now),
      number,
      supplier_id: supplierId,
      status: "draft",
      discount_e2: await lastDiscountE2(trx, supplierId),
      created_at: now.toISOString(),
      created_day: today,
      sent_day: null,
      expected_day: addDays(today, 3),
      received_day: null,
      cancelled_day: null,
      sent_total_cents: null,
      sent_line_count: null,
    })
    .execute();
  return number;
};

export const newOrder = async (c: Context<AppEnv>, { supplier }: { supplier: string }): Promise<Order> => {
  const now = c.var.clock();
  const number = await c.var.db.transaction().execute(async (trx) => {
    const supplierId = await supplierIdOf(trx, supplier);
    // Read, then write: the draft is looked for and made under the same lock (ADR-0022 §5).
    const draft = await forUpdate(
      trx
        .selectFrom("purchase_order")
        .select("number")
        .where("supplier_id", "=", supplierId)
        .where("status", "=", "draft"),
    ).executeTakeFirst();
    return draft?.number ?? insertDraft(trx, { supplierId, now });
  });
  return readOrder(c.var.db, number);
};

// CU-12, RF-CO-05, RF-CO-01: what a draft holds while it is put together (its lines, its discount, the expected
// day), each change and its «Deshacer» alike (ADR-0027 §2). Only a draft changes (409 otherwise).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import type { Order, SaveDraft } from "@shared/orders/types";
import { mustHaveChanged, orderToChange } from "./orderToChange";
import { linesOfDraft, writeLines } from "./pricedLines";
import { readOrder } from "./readOrders";

export const saveDraft = async (c: Context<AppEnv>, draft: SaveDraft): Promise<Order> => {
  const now = c.var.clock();
  const number = await c.var.db.transaction().execute(async (trx) => {
    const order = await orderToChange(trx, draft.orderId);
    const { numUpdatedRows } = await trx
      .updateTable("purchase_order")
      .set({ discount_e2: Math.round(draft.discount * 100), expected_day: draft.expectedOn })
      .where("id", "=", order.id)
      .where("status", "=", "draft")
      .executeTakeFirstOrThrow();
    mustHaveChanged(numUpdatedRows);
    await writeLines(trx, { order, lines: linesOfDraft(draft.lines), today: businessDay(now), now });
    return order.number;
  });
  return readOrder(c.var.db, number);
};

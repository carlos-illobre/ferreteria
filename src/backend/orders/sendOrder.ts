// RF-CO-01: a draft marked as sent (an internal record: nobody tells the supplier) with the day it is expected. Its
// prices are fixed with the list's and offers in force today (RF-LP-16), and so are its total and lines. An
// empty draft is not sent (409).
import type { Context } from "hono";
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { businessDay } from "@backend/app/businessDay";
import { events } from "@backend/app/events";
import type { Database } from "@backend/db/schema";
import { orderTotals } from "@shared/orders/orderTotals";
import type { Order } from "@shared/orders/types";
import { mustHaveChanged, orderToChange, type OrderToChange } from "./orderToChange";
import { writeLines } from "./pricedLines";
import { readOrder } from "./readOrders";
import { toCents } from "@shared/units/toCents";

interface Send {
  orderId: string;
  expectedOn: string | null;
}

// The lines as they are, priced again; it returns their products.
const repriceLines = async (
  trx: Transaction<Database>,
  order: OrderToChange,
  now: Date,
): Promise<string[]> => {
  const lines = await trx
    .selectFrom("purchase_order_line")
    .select(["product_id as productId", "quantity_milli as quantityMilli", "discount_e2 as discountE2"])
    .where("order_id", "=", order.id)
    .orderBy("position")
    .execute();
  if (!lines.length) throw new ApiError(409, "order_empty", "An empty order is not sent.");
  await writeLines(trx, { order, lines, today: businessDay(now), now });
  return lines.map(({ productId }) => productId);
};

const markSent = async (trx: Transaction<Database>, { send, now }: { send: Send; now: Date }) => {
  const order = await orderToChange(trx, send.orderId);
  const { numUpdatedRows } = await trx
    .updateTable("purchase_order")
    .set({ status: "sent", sent_day: businessDay(now), expected_day: send.expectedOn })
    .where("id", "=", order.id)
    .where("status", "=", "draft")
    .executeTakeFirstOrThrow();
  mustHaveChanged(numUpdatedRows);
  const productIds = await repriceLines(trx, order, now);
  const { net, lines } = orderTotals(await readOrder(trx, order.number));
  await trx
    .updateTable("purchase_order")
    .set({ sent_total_cents: toCents(net), sent_line_count: lines })
    .where("id", "=", order.id)
    .execute();
  // RF-PR-08: its discount is now its products' price base (ADR-0029 §2).
  return { number: order.number, version: await bumpCatalogVersion(trx, productIds) };
};

export const sendOrder = async (c: Context<AppEnv>, send: Send): Promise<Order> => {
  const now = c.var.clock();
  const { number, version } = await c.var.db.transaction().execute((trx) => markSent(trx, { send, now }));
  events.sendAll("catalogChanged", { version });
  return readOrder(c.var.db, number);
};

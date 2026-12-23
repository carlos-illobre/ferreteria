// RF-CO-06: an order cancelled while it is a draft or awaited, and the «Deshacer» of a change of state, which
// sends the state before (ADR-0027 §2). Conditioned on the state it comes from (409 otherwise). An order that
// stops being sent is no longer late: its anomaly closes (ADR-0037). A cancellation is its own type of action
// (RF-AU-05).
import type { Context } from "hono";
import type { Transaction } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { businessDay } from "@backend/app/businessDay";
import { closeAnomaly } from "@backend/app/closeAnomaly";
import { events } from "@backend/app/events";
import type { Database } from "@backend/db/schema";
import type { Order, SaveStatus } from "@shared/orders/types";
import { mustHaveChanged, orderToChange } from "./orderToChange";
import { readOrder } from "./readOrders";
import { touchCatalog } from "./touchCatalog";

// Back to draft, the sending is forgotten; cancelled, the day it was.
const fieldsOf = ({ to }: SaveStatus, today: string) => ({
  status: to,
  cancelled_day: to === "cancelled" ? today : null,
  ...(to === "draft" ? { sent_day: null, sent_total_cents: null, sent_line_count: null } : {}),
});

const change = async (trx: Transaction<Database>, { status, now }: { status: SaveStatus; now: Date }) => {
  const order = await orderToChange(trx, status.orderId);
  const { numUpdatedRows } = await trx
    .updateTable("purchase_order")
    .set(fieldsOf(status, businessDay(now)))
    .where("id", "=", order.id)
    .where("status", "=", status.from)
    .executeTakeFirstOrThrow();
  mustHaveChanged(numUpdatedRows);
  if (status.to === "cancelled") auditSummary({ type: "orders.cancelled" });
  if (status.from === "sent") await closeAnomaly(trx, { type: "lateOrder", key: order.id, now });
  return { number: order.number, version: await touchCatalog(trx, { ...status, orderId: order.id }) };
};

export const saveStatus = async (c: Context<AppEnv>, status: SaveStatus): Promise<Order> => {
  const now = c.var.clock();
  const { number, version } = await c.var.db.transaction().execute((trx) => change(trx, { status, now }));
  if (version !== null) events.sendAll("catalogChanged", { version });
  return readOrder(c.var.db, number);
};

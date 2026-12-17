// RF-CO-06, RF-CO-07, ADR-0037: what arrived is added to its order's lines (in SQL, ADR-0022 §5) and the order is
// left received, or partly received while a line still awaits something; the order was read in the same
// transaction (openOrderOf), so nobody changed it meanwhile. It is no longer late: its anomaly closes.
import type { Transaction } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { closeAnomaly } from "@backend/app/closeAnomaly";
import type { Database } from "@backend/db/schema";
import type { OpenOrderStatus } from "@shared/receive/types";
import type { OpenOrderRow } from "./openOrders";
import type { EnteringLine } from "./receivedLines";

type Trx = Transaction<Database>;

const addReceived = async (trx: Trx, order: OpenOrderRow, lines: EnteringLine[]): Promise<void> => {
  for (const { productId, quantity } of lines)
    await trx
      .updateTable("purchase_order_line")
      .set((eb) => ({ received_milli: eb("received_milli", "+", Math.round(quantity * 1000)) }))
      .where("order_id", "=", order.id)
      .where("product_id", "=", productId)
      .execute();
};

const statusAfter = async (trx: Trx, orderId: string): Promise<OpenOrderStatus> => {
  const short = await trx
    .selectFrom("purchase_order_line")
    .select("id")
    .where("order_id", "=", orderId)
    .whereRef("received_milli", "<", "quantity_milli")
    .executeTakeFirst();
  return short ? "partial" : "received";
};

export const settleOrder = async (
  trx: Trx,
  { order, lines, now }: { order: OpenOrderRow; lines: EnteringLine[]; now: Date },
): Promise<OpenOrderStatus> => {
  await addReceived(trx, order, lines);
  const status = await statusAfter(trx, order.id);
  await trx
    .updateTable("purchase_order")
    .set({ status, received_day: businessDay(now) })
    .where("id", "=", order.id)
    .execute();
  await closeAnomaly(trx, { type: "lateOrder", key: order.id, now });
  return status;
};

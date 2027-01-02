// CU-12: orders as the screens show them (RF-CO-01, RF-CO-05, RF-CO-06, RF-LP-16): newest first, with their lines
// in their order. One query for the orders and one for every line.
import type { Kysely, Selectable } from "kysely";
import type { Database } from "@backend/db/schema";
import type { Order } from "@shared/orders/types";
import { storedChain } from "@backend/app/storedChain";
import { lineOf, type LineRow } from "./lineOf";
import { missingOf } from "./missingOf";
import { orderCode } from "@shared/orders/orderCode";

type OrderRow = Selectable<Database["purchase_order"]> & { supplier: string };

const linesOf = (db: Kysely<Database>, orderIds: string[]): Promise<LineRow[]> =>
  db
    .selectFrom("purchase_order_line as line")
    .innerJoin("product", "product.id", "line.product_id")
    .selectAll("line")
    .select(["product.name", "product.code", "product.thumb_hash", "product.offer_until_day"])
    .select(["product.vat_rate_e2 as product_rate_e2", "product.is_list_with_vat as product_with_vat"])
    .where("line.order_id", "in", orderIds)
    .orderBy("line.position")
    .execute();

const sentTotalOf = ({ sent_total_cents, sent_line_count }: OrderRow): Order["sentTotal"] =>
  sent_total_cents === null || sent_line_count === null
    ? null
    : { net: sent_total_cents / 100, lines: sent_line_count };

const orderOf = (row: OrderRow, rows: LineRow[]): Order => {
  const isReceived = row.status === "partial" || row.status === "received";
  const lines = rows.map((line) => lineOf(line, { isDraft: row.status === "draft", isReceived }));
  return {
    id: orderCode(row.number),
    supplier: row.supplier,
    status: row.status,
    discounts: storedChain(row),
    discount: row.discount_e2 / 100,
    lines,
    createdOn: row.created_day,
    sentOn: row.sent_day,
    expectedOn: row.expected_day,
    receivedOn: row.received_day,
    cancelledOn: row.cancelled_day,
    missing: row.status === "partial" ? missingOf(lines) : null,
    sentTotal: sentTotalOf(row),
  };
};

// Every order, or only the one with that number.
export const readOrders = async (db: Kysely<Database>, number?: number): Promise<Order[]> => {
  let query = db
    .selectFrom("purchase_order")
    .innerJoin("supplier", "supplier.id", "purchase_order.supplier_id")
    .selectAll("purchase_order")
    .select("supplier.name as supplier")
    .orderBy("purchase_order.number", "desc");
  if (number !== undefined) query = query.where("purchase_order.number", "=", number);
  const orders = await query.execute();
  if (!orders.length) return [];
  const lines = await linesOf(
    db,
    orders.map(({ id }) => id),
  );
  return orders.map((order) =>
    orderOf(
      order,
      lines.filter((line) => line.order_id === order.id),
    ),
  );
};

// The order an action just wrote, as the screens show it: it is there.
export const readOrder = async (db: Kysely<Database>, number: number): Promise<Order> =>
  (await readOrders(db, number))[0] as Order;

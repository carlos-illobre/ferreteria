// RF-CO-07: the open order of each supplier, the one a delivery note is linked to: sent or partly received; with
// more than one, the oldest sent, whose goods are awaited first.
import type { Kysely } from "kysely";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { orderCode } from "@shared/orders/orderCode";
import type { OpenOrder, OpenOrderStatus } from "@shared/receive/types";

type Db = Kysely<Database>;

export interface OpenOrderRow {
  id: string;
  number: number;
  supplierId: string;
  supplier: string;
  status: OpenOrderStatus;
  discountE2: number;
  // RF-CO-05: each one of them, as stored (app/storedChain).
  discountChain: string | null;
}

// From the newest: the oldest of each supplier comes last.
const openOrders = (db: Db) =>
  db
    .selectFrom("purchase_order")
    .innerJoin("supplier", "supplier.id", "purchase_order.supplier_id")
    .select(["purchase_order.id", "number", "supplier_id as supplierId", "supplier.name as supplier"])
    .select(["status", "discount_e2 as discountE2", "discount_chain as discountChain"])
    .where("status", "in", ["sent", "partial"])
    .orderBy("sent_day", "desc")
    .orderBy("number", "desc")
    .$narrowType<{ status: OpenOrderStatus }>();

export const openOrderRows = async (db: Db): Promise<OpenOrderRow[]> => {
  const rows = await openOrders(db).execute();
  return [...new Map(rows.map((row) => [row.supplierId, row])).values()];
};

// A supplier's, read to be changed in the same transaction (ADR-0022 §5); null without one.
export const openOrderOf = async (db: Db, supplierId: string): Promise<OpenOrderRow | null> =>
  (await forUpdate(openOrders(db).where("supplier_id", "=", supplierId)).execute()).at(-1) ?? null;

// As the screen knows them: by the supplier's name.
export const openOrdersByName = (rows: OpenOrderRow[]): Record<string, OpenOrder> =>
  Object.fromEntries(rows.map((row) => [row.supplier, { id: orderCode(row.number), status: row.status }]));

// GET /api/orders/awaiting (CU-12, RF-CO-06): the orders that wait for their goods, sent or partly received: the
// menu's badge on Pedidos.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { AwaitingOrders } from "@shared/orders/types";

export const awaitingOrders = async (db: Kysely<Database>): Promise<AwaitingOrders> => {
  const { awaiting } = await db
    .selectFrom("purchase_order")
    .select((eb) => eb.fn.countAll<number | string>().as("awaiting"))
    .where("status", "in", ["sent", "partial"])
    .executeTakeFirstOrThrow();
  // PostgreSQL answers counts as text.
  return { awaiting: Number(awaiting) };
};

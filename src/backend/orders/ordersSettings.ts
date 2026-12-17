// CU-12: what Pedidos and an order need besides the orders: the business day, when an order is late
// (RF-CO-06, Administración) and every supplier to start an order with.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { readParams } from "@backend/app/readParams";
import type { OrdersSettings } from "@shared/orders/types";

export const ordersSettings = async (c: Context<AppEnv>): Promise<OrdersSettings> => {
  const [params, suppliers] = await Promise.all([
    readParams(c.var.db),
    c.var.db.selectFrom("supplier").select("name").orderBy("name").execute(),
  ]);
  return {
    today: businessDay(c.var.clock()),
    lateDays: params.late / 10_000,
    suppliers: suppliers.map(({ name }) => name),
  };
};

// CU-12, P-08 Pedidos: every order and the products to order (RF-IN-07).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import type { OrdersData } from "@shared/orders/types";
import { ordersSettings } from "./ordersSettings";
import { readOrders } from "./readOrders";
import { suggestionsOf } from "./suggestionsOf";

export const ordersScreen = async (c: Context<AppEnv>): Promise<OrdersData> => ({
  settings: await ordersSettings(c),
  orders: await readOrders(c.var.db),
  suggestions: await suggestionsOf(c.var.db),
});

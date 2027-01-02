// CU-12, P-09 Pedido: one order with its supplier's suggested products (RF-IN-07) and the offers of its list
// (RF-LP-16); null when there is no such order.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { is } from "valibot";
import { orderIdSchema } from "@shared/orders/schemas";
import type { OrderScreenData } from "@shared/orders/types";
import { offersOf } from "./offersOf";
import { orderNumber } from "@shared/orders/orderCode";
import { ordersSettings } from "./ordersSettings";
import { readOrders } from "./readOrders";
import { suggestionsOf } from "./suggestionsOf";
import { lastDiscounts } from "./supplierDraft";

export const orderScreen = async (c: Context<AppEnv>, code: string): Promise<OrderScreenData | null> => {
  const [order] = is(orderIdSchema, code) ? await readOrders(c.var.db, orderNumber(code)) : [];
  if (!order) return null;
  const supplier = await c.var.db
    .selectFrom("supplier")
    .select("id")
    .where("name", "=", order.supplier)
    .executeTakeFirstOrThrow();
  const settings = await ordersSettings(c);
  const groups = await suggestionsOf(c.var.db);
  return {
    settings,
    order,
    lastDiscounts: await lastDiscounts(c.var.db, supplier.id),
    suggestions: groups.find(({ supplier }) => supplier === order.supplier)?.products ?? [],
    offers: await offersOf(c.var.db, { supplier: order.supplier, today: settings.today }),
  };
};

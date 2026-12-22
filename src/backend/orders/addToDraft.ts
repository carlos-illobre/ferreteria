// POST /api/orders/add (CU-12 step 1, RF-LP-15): «Al pedido de PROVEEDOR» from Productos or a product's own screen
// puts one more of the product in its supplier's draft, made if it has none. The lines are priced again, as
// saveDraft does.
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import type { AddToDraft, Order } from "@shared/orders/types";
import { orderToChange } from "./orderToChange";
import { writeLines } from "./pricedLines";
import { readOrder } from "./readOrders";
import { supplierDraft } from "./supplierDraft";
import { orderCode } from "@shared/orders/orderCode";

const ONE = 1000;

export const addToDraft = async (c: Context<AppEnv>, { productId }: AddToDraft): Promise<Order> => {
  const now = c.var.clock();
  const number = await c.var.db.transaction().execute(async (trx) => {
    const product = await trx
      .selectFrom("product")
      .select("supplier_id")
      .where("id", "=", productId)
      .executeTakeFirst();
    if (!product) throw new ApiError(404, "product_not_found", "The product does not exist.");
    // The draft is locked by supplierDraft, so its lines are read and written by this request alone.
    const order = await orderToChange(
      trx,
      orderCode(await supplierDraft(trx, { supplierId: product.supplier_id, now })),
    );
    const lines = await trx
      .selectFrom("purchase_order_line")
      .select(["product_id as productId", "quantity_milli as quantityMilli", "discount_e2 as discountE2"])
      .where("order_id", "=", order.id)
      .orderBy("position")
      .execute();
    const isThere = lines.some((line) => line.productId === productId);
    const added = isThere
      ? lines.map((line) =>
          line.productId === productId ? { ...line, quantityMilli: line.quantityMilli + ONE } : line,
        )
      : [...lines, { productId, quantityMilli: ONE, discountE2: null }];
    await writeLines(trx, { order, lines: added, today: businessDay(now), now });
    return order.number;
  });
  return readOrder(c.var.db, number);
};

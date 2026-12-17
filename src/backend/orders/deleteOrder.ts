// CU-12: the «Deshacer» of a draft just started from «Para pedir» takes it away with its lines; only a draft
// (409 otherwise). Its number is not given again (ADR-0022 §5).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { mustHaveChanged, orderToChange } from "./orderToChange";

export const deleteOrder = async (
  c: Context<AppEnv>,
  { orderId }: { orderId: string },
): Promise<{ orderId: string }> => {
  await c.var.db.transaction().execute(async (trx) => {
    const order = await orderToChange(trx, orderId);
    const { numDeletedRows } = await trx
      .deleteFrom("purchase_order")
      .where("id", "=", order.id)
      .where("status", "=", "draft")
      .executeTakeFirstOrThrow();
    mustHaveChanged(numDeletedRows);
  });
  return { orderId };
};

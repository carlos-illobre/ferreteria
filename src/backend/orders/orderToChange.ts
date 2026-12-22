// CU-12: an action names an order that exists; otherwise it answers 404. What it changes is still conditioned on
// the state it comes from (ADR-0022 §5).
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import { orderNumber } from "@shared/orders/orderCode";

export interface OrderToChange {
  id: string;
  supplierId: string;
  number: number;
}

export const orderToChange = async (trx: Transaction<Database>, code: string): Promise<OrderToChange> => {
  const number = orderNumber(code);
  const found = await trx
    .selectFrom("purchase_order")
    .select(["id", "supplier_id"])
    .where("number", "=", number)
    .executeTakeFirst();
  if (!found) throw new ApiError(404, "order_not_found", "The order does not exist.");
  return { id: found.id, supplierId: found.supplier_id, number };
};

// A change of state that found the order in another one: someone else got there first.
export const mustHaveChanged = (touched: bigint): void => {
  if (touched === 0n) throw new ApiError(409, "order_changed", "The order is no longer in that state.");
};

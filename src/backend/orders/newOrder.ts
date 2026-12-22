// CU-12: a new order to a supplier starts as its draft (supplierDraft); if it already has one, that one.
import type { Context } from "hono";
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import type { Database } from "@backend/db/schema";
import type { Order } from "@shared/orders/types";
import { readOrder } from "./readOrders";
import { supplierDraft } from "./supplierDraft";

type Trx = Transaction<Database>;

const supplierIdOf = async (trx: Trx, name: string): Promise<string> => {
  const found = await trx.selectFrom("supplier").select("id").where("name", "=", name).executeTakeFirst();
  if (!found) throw new ApiError(404, "supplier_not_found", "The supplier does not exist.");
  return found.id;
};

export const newOrder = async (c: Context<AppEnv>, { supplier }: { supplier: string }): Promise<Order> => {
  const now = c.var.clock();
  const number = await c.var.db
    .transaction()
    .execute(async (trx) => supplierDraft(trx, { supplierId: await supplierIdOf(trx, supplier), now }));
  return readOrder(c.var.db, number);
};

// RF-CO-05: the discounts of an order already sent, or received, corrected: they are its products' price base from now on
// (RF-PR-08), and what was sold keeps its own. Nothing else of the order changes: its list prices and quantities stay, and
// its total is worked out again with them. Its «Deshacer» sends the ones of before (ADR-0027 §2).
import type { Context } from "hono";
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { events } from "@backend/app/events";
import { chainColumns, lineChainColumns } from "@backend/app/storedChain";
import type { Database } from "@backend/db/schema";
import { type DiscountChain, isSameChain } from "@shared/orders/discountChain";
import { orderTotals } from "@shared/orders/orderTotals";
import type { CorrectDiscounts, Order } from "@shared/orders/types";
import { mustHaveChanged, orderToChange } from "./orderToChange";
import { readOrder } from "./readOrders";
import { storedLines } from "./storedLines";

type Trx = Transaction<Database>;

const isSameOwn = (one: DiscountChain | null, other: DiscountChain | null): boolean =>
  one && other ? isSameChain(one, other) : one === other;

// Only the lines that change. Its products, all of them: the order's may be theirs.
const correctLines = async (
  trx: Trx,
  orderId: string,
  lines: CorrectDiscounts["lines"],
): Promise<string[]> => {
  const stored = new Map(
    (await storedLines(trx, orderId)).map(({ productId, discounts }) => [productId, discounts]),
  );
  for (const { productId, discounts } of lines) {
    const before = stored.get(productId);
    if (before === undefined) throw new ApiError(404, "product_not_found", "A product is not in the order.");
    if (isSameOwn(before, discounts)) continue;
    await trx
      .updateTable("purchase_order_line")
      .set(lineChainColumns(discounts))
      .where("order_id", "=", orderId)
      .where("product_id", "=", productId)
      .execute();
  }
  return [...stored.keys()];
};

const correct = async (trx: Trx, { orderId, discounts, lines }: CorrectDiscounts) => {
  const order = await orderToChange(trx, orderId);
  const { numUpdatedRows } = await trx
    .updateTable("purchase_order")
    .set(chainColumns(discounts))
    .where("id", "=", order.id)
    .where("status", "in", ["sent", "partial", "received"])
    .executeTakeFirstOrThrow();
  mustHaveChanged(numUpdatedRows);
  const productIds = await correctLines(trx, order.id, lines);
  const { netCents } = orderTotals(await readOrder(trx, order.number));
  await trx
    .updateTable("purchase_order")
    .set({ sent_total_cents: netCents })
    .where("id", "=", order.id)
    .execute();
  return { number: order.number, version: await bumpCatalogVersion(trx, productIds) };
};

export const correctDiscounts = async (c: Context<AppEnv>, given: CorrectDiscounts): Promise<Order> => {
  const { number, version } = await c.var.db.transaction().execute((trx) => correct(trx, given));
  events.sendAll("catalogChanged", { version });
  return readOrder(c.var.db, number);
};

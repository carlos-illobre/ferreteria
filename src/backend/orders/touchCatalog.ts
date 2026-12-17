// RF-PR-08, ADR-0029 §2: a sent order's discount is the base of its products' sale price (the catalog row's
// lastOrderDiscount), so a change of state into or out of sent, partly received or received stamps them with a
// new catalog version. The caller tells the devices once its transaction commits.
import type { Transaction } from "kysely";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import type { Database } from "@backend/db/schema";
import type { OrderStatus } from "@shared/orders/types";

const sentStates = new Set<OrderStatus>(["sent", "partial", "received"]);

// The new version, or null when the change touches no price base.
export const touchCatalog = async (
  trx: Transaction<Database>,
  change: { orderId: string; from: OrderStatus; to: OrderStatus },
): Promise<number | null> => {
  if (!sentStates.has(change.from) && !sentStates.has(change.to)) return null;
  const lines = await trx
    .selectFrom("purchase_order_line")
    .select("product_id")
    .where("order_id", "=", change.orderId)
    .execute();
  return bumpCatalogVersion(
    trx,
    lines.map(({ product_id }) => product_id),
  );
};

// RF-AN-02, RF-CO-09, RF-PR-08: «Usar el precio de la factura»: the invoice's price becomes the product's cost, the
// base of its price and of the margin of later sales, until its list price changes or a later order is sent
// (app/lastOrderDiscounts). Returns the new catalog version, to tell the devices once the transaction commits.
import type { Transaction } from "kysely";
import { ApiError } from "@backend/app/apiError";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { businessDay } from "@backend/app/businessDay";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";

export interface InvoiceCost {
  productId: string;
  // In pesos, in the terms of the product's list.
  invoicePrice: number;
  now: Date;
}

export const keepInvoicePrice = async (trx: Transaction<Database>, cost: InvoiceCost): Promise<number> => {
  // Read, then write (ADR-0022 §5): the list price the cost is kept against.
  const product = await forUpdate(
    trx.selectFrom("product").select("list_price_e4").where("id", "=", cost.productId),
  ).executeTakeFirst();
  const listE4 = product?.list_price_e4;
  if (!listE4)
    throw new ApiError(409, "no_list_price", "The product has no list price to keep the cost against.");
  const row = {
    cost_e4: Math.round(cost.invoicePrice * 10_000),
    list_price_e4: listE4,
    created_at: cost.now.toISOString(),
    day: businessDay(cost.now),
  };
  await trx
    .insertInto("invoice_cost")
    .values({ product_id: cost.productId, ...row })
    .onConflict((conflict) => conflict.column("product_id").doUpdateSet(row))
    .execute();
  return bumpCatalogVersion(trx, [cost.productId]);
};

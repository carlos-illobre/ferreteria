// RF-AN-02, RF-CO-09, RF-PR-08: «Usar el precio de la factura»: the invoice's price becomes the product's cost, the
// base of its price and of the margin of later sales, until its list price changes or a later order is sent
// (app/lastOrderDiscounts). The invoice's price is without VAT; it is kept in the terms of the product's list, as
// the list price it is compared with. Returns the new catalog version, to tell the devices once the transaction
// commits.
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { businessDay } from "@backend/app/businessDay";
import { listVatFactor } from "@backend/app/listVatFactor";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";

export interface InvoiceCost {
  productId: string;
  // In pesos, without VAT.
  invoicePrice: number;
  now: Date;
}

export const keepInvoicePrice = async (trx: Transaction<Database>, cost: InvoiceCost): Promise<number> => {
  // Read, then write (ADR-0022 §5): the list price the cost is kept against.
  const product = await forUpdate(
    trx
      .selectFrom("product")
      .select(["list_price_e4", "is_list_with_vat", "vat_rate_e2"])
      .where("id", "=", cost.productId),
  ).executeTakeFirst();
  if (!product?.list_price_e4)
    throw new ApiError(409, "no_list_price", "The product has no list price to keep the cost against.");
  const row = {
    cost_e4: Math.round(cost.invoicePrice * listVatFactor(product) * 10_000),
    list_price_e4: product.list_price_e4,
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

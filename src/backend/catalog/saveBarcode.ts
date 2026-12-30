// RF-VE-10: the code stays with the product for good, in place of the one associated before; a code of the
// list stays as it is. null takes the associated one away («Deshacer»). Every device hears of it (ADR-0029 §3).
// A barcode row names its product only by id: the entry gets the product with its name (RF-AU-05, ADR-0050 §1.2).
import { productMustExist } from "@backend/app/productMustExist";
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { events } from "@backend/app/events";
import type { CatalogSaved, SaveBarcode } from "@shared/catalog/types";

export const saveBarcode = async (
  c: Context<AppEnv>,
  { productId, barcode }: SaveBarcode,
): Promise<CatalogSaved> => {
  const now = c.var.clock().toISOString();
  const version = await c.var.db.transaction().execute(async (trx) => {
    const name = await productMustExist(trx, productId);
    auditSummary({ targets: [{ kind: "product", id: productId, name }] });
    await trx
      .deleteFrom("product_barcode")
      .where("product_id", "=", productId)
      .where("is_from_list", "=", 0)
      .execute();
    if (barcode !== null)
      await trx
        .insertInto("product_barcode")
        .values({ code: barcode, product_id: productId, is_from_list: 0, created_at: now })
        // One taken off before is the product's again; the list's stays the list's.
        .onConflict((conflict) => conflict.columns(["code", "product_id"]).doUpdateSet({ is_removed: 0 }))
        .execute();
    return bumpCatalogVersion(trx, [productId]);
  });
  events.sendAll("catalogChanged", { version });
  return { version };
};

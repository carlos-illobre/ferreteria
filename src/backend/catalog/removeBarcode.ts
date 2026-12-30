// RF-VE-10: one code of a product is taken off, the one associated or the list's, which the next import does not bring
// back; or put back as it was («Deshacer»). Every device hears of it (ADR-0029 §3).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { events } from "@backend/app/events";
import { productMustExist } from "@backend/app/productMustExist";
import type { CatalogSaved, RemoveBarcode } from "@shared/catalog/types";

export const removeBarcode = async (
  c: Context<AppEnv>,
  { productId, code, isRemoved }: RemoveBarcode,
): Promise<CatalogSaved> => {
  if (!isRemoved) auditSummary({ type: "catalog.barcodeSaved" });
  const version = await c.var.db.transaction().execute(async (trx) => {
    const name = await productMustExist(trx, productId);
    auditSummary({ targets: [{ kind: "product", id: productId, name }] });
    await trx
      .updateTable("product_barcode")
      .set({ is_removed: isRemoved ? 1 : 0 })
      .where("product_id", "=", productId)
      .where("code", "=", code)
      .execute();
    return bumpCatalogVersion(trx, [productId]);
  });
  events.sendAll("catalogChanged", { version });
  return { version };
};

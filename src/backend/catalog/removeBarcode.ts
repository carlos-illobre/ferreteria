// RF-VE-10: one code of a product is taken off, the one associated or the list's, which the next import does not bring
// back; or put back as it was («Deshacer»). Every device hears of it (ADR-0029 §3).
// With nothing to change (the request came again) nothing is written; a code that is gone cannot be put back: 409.
import type { Context } from "hono";
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { events } from "@backend/app/events";
import { productMustExist } from "@backend/app/productMustExist";
import type { CatalogSaved, RemoveBarcode } from "@shared/catalog/types";

// Whether the product goes without the code now.
const isOff = async (
  trx: Transaction<Database>,
  { productId, code, isRemoved }: RemoveBarcode,
): Promise<boolean> => {
  const row = await trx
    .selectFrom("product_barcode")
    .select("is_removed")
    .where("product_id", "=", productId)
    .where("code", "=", code)
    .executeTakeFirst();
  if (!row && !isRemoved) throw new ApiError(409, "barcode_gone", "The product no longer has that code.");
  return row?.is_removed !== 0;
};

const hasChanged = async (trx: Transaction<Database>, body: RemoveBarcode): Promise<boolean> => {
  const { productId, code, isRemoved } = body;
  if ((await isOff(trx, body)) === isRemoved) return false;
  await trx
    .updateTable("product_barcode")
    .set({ is_removed: isRemoved ? 1 : 0 })
    .where("product_id", "=", productId)
    .where("code", "=", code)
    .execute();
  return true;
};

const catalogVersion = async (trx: Transaction<Database>): Promise<number> =>
  (await trx.selectFrom("counter").select("value").where("name", "=", "catalog").executeTakeFirstOrThrow())
    .value;

export const removeBarcode = async (c: Context<AppEnv>, body: RemoveBarcode): Promise<CatalogSaved> => {
  const { productId, isRemoved } = body;
  if (!isRemoved) auditSummary({ type: "catalog.barcodeSaved" });
  const { version, isNew } = await c.var.db.transaction().execute(async (trx) => {
    const name = await productMustExist(trx, productId);
    auditSummary({ targets: [{ kind: "product", id: productId, name }] });
    const isNew = await hasChanged(trx, body);
    return { version: isNew ? await bumpCatalogVersion(trx, [productId]) : await catalogVersion(trx), isNew };
  });
  if (isNew) events.sendAll("catalogChanged", { version });
  return { version };
};

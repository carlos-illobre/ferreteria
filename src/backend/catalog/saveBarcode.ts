// RF-VE-10: the code stays with the product for good, in place of the one associated before; a code of the
// list stays as it is. null takes the associated one away («Deshacer»). Every device hears of it (ADR-0029 §3).
// A barcode row names its product only by id: the entry gets the product with its name (RF-AU-05, ADR-0050 §1.2).
import { productMustExist } from "@backend/app/productMustExist";
import type { Context } from "hono";
import type { Selectable, Transaction } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import type { Database } from "@backend/db/schema";
import { events } from "@backend/app/events";
import type { CatalogSaved, SaveBarcode } from "@shared/catalog/types";

// The code associated goes; one taken off before it was associated is taken off again, and the ones taken off stay so:
// the supplier's next list does not bring them back.
const takeOff = async (trx: Transaction<Database>, productId: string): Promise<void> => {
  await trx
    .updateTable("product_barcode")
    .set({ is_removed: 1, was_removed: 0 })
    .where("product_id", "=", productId)
    .where("was_removed", "=", 1)
    .where("is_removed", "=", 0)
    .execute();
  await trx
    .deleteFrom("product_barcode")
    .where("product_id", "=", productId)
    .where("is_from_list", "=", 0)
    .where("is_removed", "=", 0)
    .execute();
};

type NewBarcode = Pick<Selectable<Database["product_barcode"]>, "product_id" | "code" | "created_at">;

const associate = async (trx: Transaction<Database>, barcode: NewBarcode): Promise<void> => {
  await trx
    .updateTable("product_barcode")
    .set({ is_removed: 0, was_removed: 1 })
    .where("product_id", "=", barcode.product_id)
    .where("code", "=", barcode.code)
    .where("is_removed", "=", 1)
    .execute();
  await trx
    .insertInto("product_barcode")
    .values({ ...barcode, is_from_list: 0 })
    .onConflict((conflict) => conflict.doNothing())
    .execute();
};

export const saveBarcode = async (
  c: Context<AppEnv>,
  { productId, barcode }: SaveBarcode,
): Promise<CatalogSaved> => {
  const now = c.var.clock().toISOString();
  const version = await c.var.db.transaction().execute(async (trx) => {
    const name = await productMustExist(trx, productId);
    auditSummary({ targets: [{ kind: "product", id: productId, name }] });
    await takeOff(trx, productId);
    if (barcode !== null) await associate(trx, { product_id: productId, code: barcode, created_at: now });
    return bumpCatalogVersion(trx, [productId]);
  });
  events.sendAll("catalogChanged", { version });
  return { version };
};

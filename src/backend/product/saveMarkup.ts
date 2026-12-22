// RF-PR-02: the % chosen for a product in Productos or in its own screen, remembered and preselected in its next
// sale, the same one charging a sale leaves; the last choice wins. Every device hears of it (ADR-0029 §3).
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { events } from "@backend/app/events";
import type { CatalogSaved } from "@shared/catalog/types";
import type { SaveMarkup } from "@shared/product/types";

export const saveMarkup = async (
  c: Context<AppEnv>,
  { productId, markup }: SaveMarkup,
): Promise<CatalogSaved> => {
  const version = await c.var.db.transaction().execute(async (trx) => {
    const { numUpdatedRows } = await trx
      .updateTable("product")
      .set({ last_markup_e2: Math.round(markup * 100) })
      .where("id", "=", productId)
      .executeTakeFirstOrThrow();
    if (numUpdatedRows === 0n) throw new ApiError(404, "product_not_found", "The product does not exist.");
    return bumpCatalogVersion(trx, [productId]);
  });
  events.sendAll("catalogChanged", { version });
  return { version };
};

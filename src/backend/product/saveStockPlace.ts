// RF-IN-06, RF-IN-07: where the product is in the shop and under how many units it is suggested for the next
// order; both optional, the last change wins («Deshacer» saves the ones before). The devices' catalog does not
// keep them, so its version stays.
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import type { StockPlace } from "@shared/catalog/types";
import type { SaveStockPlace } from "@shared/product/types";

export const saveStockPlace = async (
  c: Context<AppEnv>,
  { productId, location, minStock }: SaveStockPlace,
): Promise<StockPlace> => {
  const place = { location: location || null, minStock };
  const { numUpdatedRows } = await c.var.db
    .updateTable("product")
    .set({
      location: place.location,
      min_stock_milli: minStock === null ? null : Math.round(minStock * 1000),
    })
    .where("id", "=", productId)
    .executeTakeFirstOrThrow();
  if (numUpdatedRows === 0n) throw new ApiError(404, "product_not_found", "The product does not exist.");
  return place;
};

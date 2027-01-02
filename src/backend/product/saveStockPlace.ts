// RF-IN-06, RF-IN-07: where the product is in the shop and under how many units it is suggested for the next
// order; both optional, the last change wins («Deshacer» saves the ones before). The minimum comes in the unit its screen showed
// (RF-VE-18). The devices' catalog does not keep them, so its version stays.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { inProductUnit } from "@backend/app/inProductUnit";
import type { StockPlace } from "@shared/catalog/types";
import type { SaveStockPlace } from "@shared/product/types";

export const saveStockPlace = async (
  c: Context<AppEnv>,
  { productId, location, minStock, unit }: SaveStockPlace,
): Promise<StockPlace> => {
  const place = { location: location || null, minStock };
  await c.var.db.transaction().execute(async (trx) => {
    const min = await inProductUnit(trx, { productId, quantity: minStock ?? 0, unit });
    await trx
      .updateTable("product")
      .set({
        location: place.location,
        min_stock_milli: minStock === null ? null : Math.round(min * 1000),
      })
      .where("id", "=", productId)
      .execute();
  });
  return place;
};

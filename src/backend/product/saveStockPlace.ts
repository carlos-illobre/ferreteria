// RF-IN-06, RF-IN-07: where the product is in the shop and under how many units it is suggested for the next
// order; both optional, the last change wins («Deshacer» saves the ones before). The minimum comes in the unit its screen showed
// (RF-VE-18). The devices' catalog keeps the minimum only of what a person chose
// the unit of: only then they hear of it.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { events } from "@backend/app/events";
import { inProductUnit } from "@backend/app/inProductUnit";
import type { StockPlace } from "@shared/catalog/types";
import type { SaveStockPlace } from "@shared/product/types";

export const saveStockPlace = async (
  c: Context<AppEnv>,
  { productId, location, minStock, unit }: SaveStockPlace,
): Promise<StockPlace> => {
  const place = { location: location || null, minStock };
  const version = await c.var.db.transaction().execute(async (trx) => {
    const min = await inProductUnit(trx, { productId, quantity: minStock ?? 0, unit });
    const { unit_content_milli: content } = await trx
      .updateTable("product")
      .set({
        location: place.location,
        min_stock_milli: minStock === null ? null : Math.round(min * 1000),
      })
      .where("id", "=", productId)
      .returning("unit_content_milli")
      .executeTakeFirstOrThrow();
    return content === null ? null : bumpCatalogVersion(trx, [productId]);
  });
  if (version !== null) events.sendAll("catalogChanged", { version });
  return place;
};

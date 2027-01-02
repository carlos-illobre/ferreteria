// RF-VE-18, ADR-0023 §8, CU-08: what a product is sold by, and how much of it what the list says brings, chosen by a person. Its stock and its
// minimum are converted by exactly that, in a movement of the ledger that says the new unit; what was sold and moved
// keeps its own. Taken back with nothing moved meanwhile («Deshacer»), the stock is again the one it was, also where the sum does not
// come out even. The unit the list gives is the list's: 409.
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { productUnits } from "@shared/sell/productUnits";
import { bumpCatalogVersion } from "./bumpCatalogVersion";
import { businessDay } from "./businessDay";
import { newId } from "./newId";
import { unitColumns } from "./unitColumns";
import { type OwnUnit, type UnitColumns, unitOfRow } from "./unitOfRow";

type Trx = Transaction<Database>;

export interface UnitChange extends OwnUnit {
  productId: string;
  userId: string;
  now: Date;
}

const lockedProduct = async (trx: Trx, productId: string) => {
  const product = await forUpdate(
    trx
      .selectFrom("product")
      .select(["unit", "unit_content_milli", "stock_milli", "min_stock_milli"])
      .where("id", "=", productId)
      .where("linked_product_id", "is", null),
  ).executeTakeFirst();
  if (!product) throw new ApiError(404, "product_not_found", "The product does not exist.");
  if (product.unit !== null && product.unit_content_milli === null)
    throw new ApiError(409, "unit_of_list", "The product's unit is the one its list gives.");
  return product;
};

const isSame = (a: UnitColumns, b: UnitColumns): boolean =>
  a.unit === b.unit && a.unit_content_milli === b.unit_content_milli;

// The stock a change that left the one there is came from: as converting it, but for what the thousandths took (33,333 bags of 3 kg came from
// 100 kg, not from 99,999). Whatever the order of the ledger, one that does not convert to what there is, is not it.
const stockBefore = async (
  trx: Trx,
  { productId, stockMilli, times }: { productId: string; stockMilli: number; times: number },
): Promise<number | undefined> => {
  const changes = await trx
    .selectFrom("stock_movement")
    .select("quantity_milli")
    .where("product_id", "=", productId)
    .where("kind", "=", "unit")
    .where("stock_after_milli", "=", stockMilli)
    .orderBy("created_at", "desc")
    .orderBy("id", "desc")
    .execute();
  return changes
    .map(({ quantity_milli }) => stockMilli - quantity_milli)
    .find((before) => Math.round(before / times) === stockMilli);
};

export const changeUnit = async (trx: Trx, change: UnitChange): Promise<void> => {
  const { productId, userId, now } = change;
  const before = await lockedProduct(trx, productId);
  const next = unitColumns(change);
  if (isSame(before, next)) return;
  const times = productUnits(unitOfRow(before), change);
  const stockMilli = before.stock_milli;
  const stock = (await stockBefore(trx, { productId, stockMilli, times })) ?? Math.round(stockMilli * times);
  const min = before.min_stock_milli;
  await trx
    .updateTable("product")
    .set({ ...next, stock_milli: stock, min_stock_milli: min === null ? null : Math.round(min * times) })
    // Its own step was of the unit it had (RF-VE-07).
    .set({ sale_step_milli: null })
    .where("id", "=", productId)
    .execute();
  await trx
    .insertInto("stock_movement")
    .values({
      ...{ id: newId(now), product_id: productId, kind: "unit", origin_id: null, ...next },
      ...{ quantity_milli: stock - before.stock_milli, stock_after_milli: stock },
      ...{ write_off_reason: null, reason_text: null, user_id: userId },
      ...{ created_at: now.toISOString(), day: businessDay(now) },
    })
    .execute();
  await bumpCatalogVersion(trx, [productId]);
};

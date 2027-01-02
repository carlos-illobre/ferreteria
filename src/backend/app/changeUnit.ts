// RF-VE-18, ADR-0023 §8, CU-08: what a product is sold by, and how much of it what the list says brings, chosen by a person. Its stock and its
// minimum are converted by exactly that, in a movement of the ledger that says the new unit; what was sold and moved
// keeps its own. Taken back with nothing moved meanwhile («Deshacer»), the stock and the minimum are again the ones they were, also where the sum does
// not come out even. The unit the list gives is the list's: 409.
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { unitTimes } from "@shared/sell/unitTimes";
import { bumpCatalogVersion } from "./bumpCatalogVersion";
import { businessDay } from "./businessDay";
import { newId } from "./newId";
import { unitColumns } from "./unitColumns";
import { type OwnUnit, type UnitColumns, unitOfRow } from "./unitOfRow";

type Trx = Transaction<Database>;

export interface UnitChange extends OwnUnit {
  isCorrection?: boolean | undefined;
  productId: string;
  userId: string;
  now: Date;
}

const lockedProduct = async (trx: Trx, productId: string) => {
  const product = await forUpdate(
    trx
      .selectFrom("product")
      .select(["unit", "unit_content_milli", "stock_milli", "min_stock_milli", "is_counted"])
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

type Locked = Awaited<ReturnType<typeof lockedProduct>>;

// What it brings, in the same unit, says nothing of what there is: whoever changes it says whether it was wrong.
const hasSome = ({ min_stock_milli: min, is_counted, stock_milli: stock }: Locked): boolean =>
  Boolean(min) || (is_counted === 1 && stock !== 0);

const mustSayStock = (before: Locked, { unit, isCorrection }: UnitChange): void => {
  if (unit === before.unit && isCorrection === undefined && hasSome(before))
    throw new ApiError(409, "stock_unsaid", "Whether what it brought was wrong has to be said.");
};

// What a change before left as it is now (the stock, the minimum) came from: the same as converting it, but for what the thousandths took (33,333
// bags of 3 kg came from 100 kg, not from 99,999). Whatever the order of the ledger, one that does not convert to what there is, is not it.
const converted = (now: number, times: number, came: (number | null)[]): number =>
  came.find((before): before is number => before !== null && Math.round(before / times) === now) ??
  Math.round(now * times);

const changesBefore = (trx: Trx, productId: string) =>
  trx
    .selectFrom("stock_movement")
    .select(["quantity_milli", "stock_after_milli", "min_before_milli"])
    .where("product_id", "=", productId)
    .where("kind", "=", "unit")
    .orderBy("created_at", "desc")
    .orderBy("id", "desc")
    .execute();

const convertedOf = async (trx: Trx, before: Locked, change: UnitChange) => {
  const times = unitTimes(unitOfRow(before), change);
  const changes = await changesBefore(trx, change.productId);
  const { stock_milli: stock, min_stock_milli: min } = before;
  const stocks = changes
    .filter(({ stock_after_milli }) => stock_after_milli === stock)
    .map(({ quantity_milli }) => stock - quantity_milli);
  const mins = changes.map(({ min_before_milli }) => min_before_milli);
  return {
    stock_milli: converted(stock, times, stocks),
    min_stock_milli: min === null ? null : converted(min, times, mins),
  };
};

export const changeUnit = async (trx: Trx, change: UnitChange): Promise<void> => {
  const { productId, userId, now } = change;
  const before = await lockedProduct(trx, productId);
  const next = unitColumns(change);
  if (isSame(before, next)) return;
  mustSayStock(before, change);
  const kept = await convertedOf(trx, before, change);
  await trx
    .updateTable("product")
    .set({ ...next, ...kept })
    // Its own step was of the unit it had (RF-VE-07).
    .set({ sale_step_milli: null })
    .where("id", "=", productId)
    .execute();
  await trx
    .insertInto("stock_movement")
    .values({
      ...{ id: newId(now), product_id: productId, kind: "unit", origin_id: null, ...next },
      ...{ quantity_milli: kept.stock_milli - before.stock_milli, stock_after_milli: kept.stock_milli },
      ...{ min_before_milli: before.min_stock_milli },
      ...{ write_off_reason: null, reason_text: null, user_id: userId },
      ...{ created_at: now.toISOString(), day: businessDay(now) },
    })
    .execute();
  await bumpCatalogVersion(trx, [productId]);
};

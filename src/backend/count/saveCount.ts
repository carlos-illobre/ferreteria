// POST /api/count/save (CU-11, RF-IN-04, RF-IN-05, RF-IN-02): the count replaces the stock and makes the product
// counted; a counted one counted again with a difference that reaches the threshold opens an anomaly (RF-AN-03).
// Every device hears of the new stock (ADR-0029 §3).
import type { Context } from "hono";
import type { Transaction } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { events } from "@backend/app/events";
import { inProductUnit } from "@backend/app/inProductUnit";
import { moveStock } from "@backend/app/moveStock";
import { newId } from "@backend/app/newId";
import { openAnomaly } from "@backend/app/openAnomaly";
import { readParams } from "@backend/app/readParams";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { isCountDifferent } from "@shared/count/isCountDifferent";
import type { CountSaved, SaveCount } from "@shared/count/types";

type Trx = Transaction<Database>;

// Read, then write (ADR-0022 §5): the stock the count is compared with, locked until the transaction ends.
const productBefore = async (trx: Trx, productId: string) => {
  const product = await forUpdate(
    trx
      .selectFrom("product")
      .select(["name", "stock_milli", "is_counted", "unit", "unit_content_milli"])
      .where("id", "=", productId),
  ).executeTakeFirst();
  if (!product) throw new ApiError(404, "product_not_found", "The product does not exist.");
  return product;
};

const catalogVersion = async (trx: Trx): Promise<number> =>
  (await trx.selectFrom("counter").select("value").where("name", "=", "catalog").executeTakeFirstOrThrow())
    .value;

export const saveCount = async (
  c: Context<AppEnv>,
  { productId, quantity, unit }: SaveCount,
): Promise<CountSaved> => {
  const now = c.var.clock();
  const userId = c.var.session.userId;
  const version = await c.var.db.transaction().execute(async (trx) => {
    const before = await productBefore(trx, productId);
    // RF-VE-18: counted in the unit its screen showed.
    const countedMilli = Math.round((await inProductUnit(trx, { productId, quantity, unit })) * 1000);
    const { countDiff } = await readParams(trx);
    await moveStock(trx, { kind: "count", productId, countedMilli, originId: null, userId, now });
    const unitSaid = before.unit_content_milli === null ? {} : { unit: before.unit };
    const was = { stock: before.stock_milli / 1000, isCounted: before.is_counted === 1 };
    if (isCountDifferent(was, countedMilli / 1000, countDiff / 10_000))
      await openAnomaly(trx, {
        type: "countDifference",
        key: newId(now),
        subject: before.name,
        data: { productId, stockMilli: before.stock_milli, countedMilli, ...unitSaid },
        originId: null,
        userId,
        now,
      });
    return catalogVersion(trx);
  });
  events.sendAll("catalogChanged", { version });
  return { version };
};

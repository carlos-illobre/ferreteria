// RF-LP-24: «Está mal»: whoever sees a product's row may say that its price is wrong. It opens an anomaly, stays in Actividad and the
// product says «precio en duda» everywhere, without blocking its sale, until somebody who may import lists settles it. Said twice,
// it is one.
import type { Context } from "hono";
import type { Kysely, Transaction } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { closeAnomaly } from "@backend/app/closeAnomaly";
import { events } from "@backend/app/events";
import { importedWhen } from "@backend/app/importedWhen";
import { newId } from "@backend/app/newId";
import { openAnomaly } from "@backend/app/openAnomaly";
import { personName } from "@backend/app/personName";
import type { Database } from "@backend/db/schema";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { PriceDoubt, ReportPrice, SettlePrice } from "@shared/lists/productRowTypes";

const openDoubt = (db: Kysely<Database>, productId: string) =>
  db
    .selectFrom("price_doubt")
    .selectAll()
    .where("product_id", "=", productId)
    .where("settled_at", "is", null)
    .executeTakeFirst();

export const doubtOf = async (
  db: Kysely<Database>,
  productId: string,
  now: Date,
): Promise<PriceDoubt | null> => {
  const doubt = await openDoubt(db, productId);
  return (
    (doubt && {
      by: await personName(db, doubt.user_id),
      ...{ when: importedWhen(doubt.created_at, now), note: doubt.note },
    }) ??
    null
  );
};

const productOf = async (db: Kysely<Database>, id: string) => {
  const product = await db
    .selectFrom("product")
    .innerJoin("supplier", "supplier.id", "product.supplier_id")
    .select(["product.id", "product.name", "code", "list_price_e4", "list_sheet", "list_row"])
    .select("supplier.name as supplier")
    .where("product.id", "=", id)
    .executeTakeFirst();
  if (!product) throw new ApiError(404, "product_not_found", "There is no such product.");
  return product;
};

const mark = async (trx: Transaction<Database>, id: string, is_price_doubted: 0 | 1): Promise<number> => {
  await trx.updateTable("product").set({ is_price_doubted }).where("id", "=", id).execute();
  return bumpCatalogVersion(trx, [id]);
};

type Doubted = Awaited<ReturnType<typeof productOf>>;

const write = ({ var: { db, clock, session } }: Context<AppEnv>, product: Doubted, note: string | null) => {
  const now = clock();
  const id = newId(now);
  const { list_price_e4: price_e4, list_row } = product;
  return db.transaction().execute(async (trx) => {
    await trx
      .insertInto("price_doubt")
      .values({
        ...{ id, product_id: product.id, user_id: session.userId, note, price_e4, list_row },
        ...{ created_at: now.toISOString(), settled_at: null, settled_by: null, result: null },
      })
      .execute();
    await openAnomaly(trx, {
      type: "priceDoubted",
      data: {
        ...{ productId: product.id, supplier: product.supplier, priceE4: price_e4, note },
        ...{ sheet: product.list_sheet, row: list_row },
      },
      ...{ key: id, subject: product.name, originId: product.id, userId: session.userId, now },
    });
    return mark(trx, product.id, 1);
  });
};

export const reportPrice = async (
  c: Context<AppEnv>,
  { productId, note }: ReportPrice,
): Promise<PriceDoubt> => {
  const { db, clock } = c.var;
  const product = await productOf(db, productId);
  auditSummary({ targets: [{ kind: "product", id: product.id, name: product.name }] });
  if (!(await openDoubt(db, productId)))
    events.sendAll("catalogChanged", { version: await write(c, product, note ?? null) });
  return (await doubtOf(db, productId, clock())) as PriceDoubt;
};

// right: «Está bien»; corrected: its price was wrong and is not any more.
export const settlePrice = async (c: Context<AppEnv>, { productId, result }: SettlePrice): Promise<void> => {
  const { db, clock, session } = c.var;
  const product = await productOf(db, productId);
  auditSummary({ targets: [{ kind: "product", id: product.id, name: product.name }] });
  const doubt = await openDoubt(db, productId);
  if (!doubt) throw new ApiError(409, "doubt_settled", "Somebody settled it already.");
  if (result === "corrected" && doubt.price_e4 === product.list_price_e4)
    throw new ApiError(409, "price_unchanged", "Its price is still the one somebody said is wrong.");
  const now = clock();
  const version = await db.transaction().execute(async (trx) => {
    await trx
      .updateTable("price_doubt")
      .set({ settled_at: now.toISOString(), settled_by: session.userId, result })
      .where("id", "=", doubt.id)
      .execute();
    await closeAnomaly(trx, { type: "priceDoubted", key: doubt.id, now });
    return mark(trx, productId, 0);
  });
  events.sendAll("catalogChanged", { version });
};

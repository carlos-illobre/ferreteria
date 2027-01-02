// ADR-0039 §2, RF-CC-04, RF-SC-15, RF-VE-05: what priced a product when a sale was made: its list price, in pesos, whether it
// included VAT, its VAT rate and the discount it had by then (discountAt). One written later (without internet, from the
// notebook) may find another list or another order. Each import keeps what the price and the rate were before it (RF-LP-07; vatRateAt)
// and whether its own prices include VAT (RF-LP-06).
import type { Kysely } from "kysely";
import { fromE2 } from "@shared/units/fromE2";
import type { Database } from "@backend/db/schema";
import { listedPriceOf } from "@shared/sell/listedPriceOf";
import { listPrices } from "@shared/sell/listPrices";
import { toE4 } from "@shared/units/toE4";
import { discountAt } from "./discountAt";
import type { SellProduct } from "./sellProducts";
import { vatRateAt } from "./vatRateAt";

type Db = Kysely<Database>;
type ListFacts = Pick<
  SellProduct,
  "listPrice" | "listedPrice" | "listIncludesVat" | "vatRate" | "lastOrderDiscount"
>;

const priceBefore = async (db: Db, productId: string, at: string): Promise<number | null> => {
  const next = await db
    .selectFrom("list_price_change as change")
    .innerJoin("list_import", "list_import.id", "change.import_id")
    .select("change.before_e4")
    .where("change.product_id", "=", productId)
    .where("list_import.imported_at", ">", at)
    .orderBy("list_import.imported_at")
    .limit(1)
    .executeTakeFirst();
  return next?.before_e4 ?? null;
};

const rateOf = async (db: Db, productId: string, at: string): Promise<number> => {
  const { rate } = await db
    .selectFrom("product")
    .select((eb) => vatRateAt(eb.val(at)).as("rate"))
    .where("product.id", "=", productId)
    .executeTakeFirstOrThrow();
  return rate / 100;
};

// The supplier's list in force then.
const vatOf = async (db: Db, productId: string, at: string): Promise<0 | 1 | null> => {
  const last = await db
    .selectFrom("list_import")
    .innerJoin("product", "product.supplier_id", "list_import.supplier_id")
    .select("list_import.is_with_vat")
    .where("product.id", "=", productId)
    .where("list_import.imported_at", "<=", at)
    .orderBy("list_import.imported_at", "desc")
    .limit(1)
    .executeTakeFirst();
  return last?.is_with_vat ?? null;
};

// In the lists today, or then: the first price that changed since says it had one, also if a later list left it out.
const wasInList = ({ status }: SellProduct, before: number | null): boolean =>
  before !== null || status === "listed" || status === "notForSale";

// One that was in no list keeps its own: the supplier's later lists did not touch it.
const includedVat = async (
  db: Db,
  product: SellProduct,
  { before, at }: { before: number | null; at: string },
): Promise<boolean> => {
  const vat = wasInList(product, before) ? await vatOf(db, product.id, at) : null;
  return vat === null ? product.listIncludesVat : vat === 1;
};

export const listAt = async (db: Db, product: SellProduct, when: Date): Promise<ListFacts> => {
  const at = when.toISOString();
  const { id } = product;
  const before = await priceBefore(db, id, at);
  const listE4 = before ?? toE4(listedPriceOf(product));
  return {
    // Per unit of sale, by what it brings in the product given (RF-VE-18).
    ...listPrices(listE4 / 10_000, product.content ?? null),
    listIncludesVat: await includedVat(db, product, { before, at }),
    vatRate: await rateOf(db, id, at),
    lastOrderDiscount: fromE2(await discountAt(db, { id, listE4, at: when })),
  };
};

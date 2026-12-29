// ADR-0039 §2, RF-CC-04, RF-SC-15, RF-VE-05: a product's list price, in pesos, and whether it included VAT, when a sale was
// made: one written later (without internet, from the notebook) may find another list in force. Each import keeps what the
// price was before it (RF-LP-07) and whether its own prices include VAT (RF-LP-06).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { SellProduct } from "./sellProducts";

type Db = Kysely<Database>;
type ListFacts = Pick<SellProduct, "listPrice" | "listIncludesVat">;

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

export const listAt = async (db: Db, product: SellProduct, when: Date): Promise<ListFacts> => {
  const at = when.toISOString();
  const [before, vat] = [await priceBefore(db, product.id, at), await vatOf(db, product.id, at)];
  // One no longer in the lists, or that never was, keeps its own: the supplier's later lists did not touch it.
  const isInList = product.status === "listed" || product.status === "notForSale";
  return {
    listPrice: before === null ? product.listPrice : before / 10_000,
    listIncludesVat: isInList && vat !== null ? vat === 1 : product.listIncludesVat,
  };
};

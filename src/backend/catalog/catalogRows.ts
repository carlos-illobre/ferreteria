// ADR-0029 §1–2: the rows of the products that changed after a catalog version (0: every product), with what
// each row gathers from other tables, and the ids the devices drop: a provisional product once linked to a
// listed one (RF-CO-08). Products are never deleted.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { CatalogRow } from "@shared/catalog/types";
import { rowOf } from "./rowOf";

type Db = Kysely<Database>;

export interface CatalogRows {
  rows: CatalogRow[];
  deletedIds: string[];
}

const changedIds = (db: Db, since: number) =>
  db.selectFrom("product").select("id").where("catalog_version", ">", since);

const changedProducts = (db: Db, since: number) =>
  db
    .selectFrom("product")
    .innerJoin("supplier", "supplier.id", "product.supplier_id")
    .selectAll("product")
    .select("supplier.name as supplier_name")
    .where("product.catalog_version", ">", since)
    .orderBy("product.id")
    .execute();

// When each supplier's list in force came in (RF-LP-18: one per supplier).
const listDates = async (db: Db): Promise<Map<string, string>> => {
  const sheets = await db
    .selectFrom("supplier_sheet")
    .select(["supplier_id", "imported_at"])
    .where("state", "=", "current")
    .where("supplier_id", "is not", null)
    .where("imported_at", "is not", null)
    .$narrowType<{ supplier_id: string; imported_at: string }>()
    .execute();
  return new Map(sheets.map(({ supplier_id, imported_at }) => [supplier_id, imported_at]));
};

// The associated code before the list's ones, so it is the one the screens show (RF-VE-10).
const barcodesOf = async (db: Db, since: number): Promise<Map<string, string[]>> => {
  const codes = await db
    .selectFrom("product_barcode")
    .select(["product_id", "code"])
    .where("product_id", "in", changedIds(db, since))
    .orderBy("is_from_list")
    .orderBy("created_at")
    .orderBy("code")
    .execute();
  const byProduct = new Map<string, string[]>();
  for (const { product_id, code } of codes)
    byProduct.set(product_id, [...(byProduct.get(product_id) ?? []), code]);
  return byProduct;
};

// RF-PR-08: the discount of the last order sent with the product (its line's, or the order's).
const lastOrderDiscounts = async (db: Db, since: number): Promise<Map<string, number>> => {
  const lines = await db
    .selectFrom("purchase_order_line as line")
    .innerJoin("purchase_order as purchase", "purchase.id", "line.order_id")
    .select(["line.product_id", "line.discount_e2 as line_e2", "purchase.discount_e2 as order_e2"])
    .where("line.product_id", "in", changedIds(db, since))
    .where("purchase.status", "in", ["sent", "partial", "received"])
    .orderBy("purchase.sent_day")
    .orderBy("purchase.created_at")
    .execute();
  return new Map(lines.map(({ product_id, line_e2, order_e2 }) => [product_id, line_e2 ?? order_e2]));
};

export const catalogRows = async (db: Db, since: number): Promise<CatalogRows> => {
  const [products, dates, barcodes, discounts] = await Promise.all([
    changedProducts(db, since),
    listDates(db),
    barcodesOf(db, since),
    lastOrderDiscounts(db, since),
  ]);
  const linked = products.filter((product) => product.linked_product_id !== null);
  const rows = products
    .filter((product) => product.linked_product_id === null)
    .map(({ supplier_name, ...product }) =>
      rowOf({
        product,
        supplier: supplier_name,
        listedAt: dates.get(product.supplier_id) ?? product.created_at,
        barcodes: barcodes.get(product.id) ?? [],
        lastOrderDiscountE2: discounts.get(product.id) ?? null,
      }),
    );
  return { rows, deletedIds: linked.map(({ id }) => id) };
};
